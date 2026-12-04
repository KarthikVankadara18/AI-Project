import json
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from bson import ObjectId
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pymongo import MongoClient
from pymongo.errors import PyMongoError
from starlette.concurrency import run_in_threadpool

from .rules import RULES, redact
from .validator import CSVProblem, MAX_BYTES, make_report

ROOT = Path(__file__).resolve().parents[2]
SAMPLE = ROOT / "data" / "sample_messy.csv"
UI = ROOT / "frontend" / "dist"
mongo_client = MongoClient(os.getenv("MONGODB_URI", "mongodb://localhost:27017/"), tz_aware=True)
uploads_collection = mongo_client["hr_data_validator"]["uploads"]


@asynccontextmanager
async def lifespan(app):
    yield
    mongo_client.close()


app = FastAPI(
    title="Rostercheck",
    version="1.0.0",
    description="Deterministic HR onboarding CSV validation.",
    lifespan=lifespan,
)


@app.exception_handler(CSVProblem)
async def csv_problem(request, exc):
    return JSONResponse({"detail": str(exc)}, status_code=400, headers={"Cache-Control": "no-store"})


def column_map(header):
    if header is None:
        return {}
    try:
        mapping = json.loads(header)
    except (ValueError, RecursionError):
        raise CSVProblem("The column mapping must be a JSON object.") from None
    if not isinstance(mapping, dict):
        raise CSVProblem("The column mapping must be a JSON object.")
    return mapping


def validated_response(data, mapping):
    return JSONResponse(make_report(data, mapping), headers={"Cache-Control": "no-store"})


def safe_filename(name):
    filename = (name or "upload.csv").replace("\\", "/").rsplit("/", 1)[-1]
    return redact(filename)[:255] or "upload.csv"


def persist_upload(report, filename, upload_id=None):
    source_data = report["source_data"]
    stored_report = {key: value for key, value in report.items() if key != "source_data"}
    now = datetime.now(timezone.utc)
    document = {
        "filename": safe_filename(filename),
        "uploaded_at": now,
        "source_data": source_data,
        "report": stored_report,
    }
    saved_at = now
    if upload_id:
        if not ObjectId.is_valid(upload_id):
            raise CSVProblem("The saved upload ID is invalid. Upload the file again.")
        object_id = ObjectId(upload_id)
        existing = uploads_collection.find_one({"_id": object_id}, {"filename": 1, "uploaded_at": 1})
        if existing is None:
            raise HTTPException(404, "This saved upload no longer exists. Upload the file again.")
        document["filename"] = existing["filename"]
        document["uploaded_at"] = existing["uploaded_at"]
        saved_at = existing["uploaded_at"]
        result = uploads_collection.replace_one({"_id": object_id}, document)
        if not result.matched_count:
            raise HTTPException(404, "This saved upload no longer exists. Upload the file again.")
    else:
        object_id = uploads_collection.insert_one(document).inserted_id
    return str(object_id), saved_at


def upload_response(data, mapping, filename, upload_id):
    report = make_report(data, mapping, include_source_data=True)
    saved_id, uploaded_at = persist_upload(report, filename, upload_id)
    report.pop("source_data")
    report["upload_id"] = saved_id
    report["uploaded_at"] = uploaded_at.isoformat()
    return JSONResponse(report, headers={"Cache-Control": "no-store"})


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/rules")
def rules():
    return [{"key": key, "label": label, "description": description} for key, (label, description) in RULES.items()]


@app.post("/api/sample")
def sample(x_column_map: str | None = Header(default=None)):
    return validated_response(SAMPLE.read_bytes(), column_map(x_column_map))


@app.get("/api/uploads")
def list_uploads():
    try:
        documents = uploads_collection.find(
            {}, {"filename": 1, "uploaded_at": 1, "report.summary": 1}
        ).sort("uploaded_at", -1).limit(20)
        return JSONResponse([
            {
                "upload_id": str(document["_id"]),
                "filename": document["filename"],
                "uploaded_at": document["uploaded_at"].isoformat(),
                "summary": document["report"]["summary"],
            }
            for document in documents
        ], headers={"Cache-Control": "no-store"})
    except PyMongoError:
        raise HTTPException(503, "MongoDB is unavailable. Check that it is running and MONGODB_URI is correct.") from None


@app.get("/api/uploads/{upload_id}")
def get_upload(upload_id: str):
    if not ObjectId.is_valid(upload_id):
        raise HTTPException(400, "The saved upload ID is invalid.")
    try:
        document = uploads_collection.find_one({"_id": ObjectId(upload_id)})
    except PyMongoError:
        raise HTTPException(503, "MongoDB is unavailable. Check that it is running and MONGODB_URI is correct.") from None
    if document is None:
        raise HTTPException(404, "This saved upload was not found.")
    return JSONResponse({
        "upload_id": str(document["_id"]),
        "filename": document["filename"],
        "uploaded_at": document["uploaded_at"].isoformat(),
        "report": document["report"],
    }, headers={"Cache-Control": "no-store"})


@app.post("/api/validate", openapi_extra={
    "requestBody": {"required": True, "content": {"text/csv": {"schema": {"type": "string", "format": "binary"}}}},
})
async def validate(
    request: Request,
    x_column_map: str | None = Header(default=None),
    x_file_name: str | None = Header(default=None),
    x_upload_id: str | None = Header(default=None),
):
    """Send the CSV bytes as the body. An optional X-Column-Map header maps fields to zero-based column indices."""
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_BYTES:
            raise HTTPException(413, "The file exceeds the 2 MiB upload limit.")
        data.extend(chunk)
    try:
        return await run_in_threadpool(
            upload_response, bytes(data), column_map(x_column_map), x_file_name, x_upload_id
        )
    except PyMongoError:
        raise HTTPException(
            503, "Could not save this upload to MongoDB. Check that MongoDB is running and MONGODB_URI is correct."
        ) from None


if UI.is_dir():
    app.mount("/", StaticFiles(directory=UI, html=True), name="frontend")
