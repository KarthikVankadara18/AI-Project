import unittest
from copy import deepcopy
from types import SimpleNamespace
from unittest.mock import patch

import httpx
from bson import ObjectId

from app.main import app
from app.validator import MAX_BYTES


class FakeCursor:
    def __init__(self, documents):
        self.documents = documents

    def sort(self, key, direction):
        self.documents.sort(key=lambda document: document[key], reverse=direction < 0)
        return self

    def limit(self, count):
        self.documents = self.documents[:count]
        return self

    def __iter__(self):
        return iter(self.documents)


class FakeCollection:
    def __init__(self):
        self.documents = []

    def insert_one(self, document):
        stored = deepcopy(document)
        stored["_id"] = ObjectId()
        self.documents.append(stored)
        return SimpleNamespace(inserted_id=stored["_id"])

    def find_one(self, query, projection=None):
        return next((doc for doc in self.documents if doc["_id"] == query["_id"]), None)

    def find(self, query=None, projection=None):
        return FakeCursor(list(self.documents))

    def replace_one(self, query, document):
        for index, existing in enumerate(self.documents):
            if existing["_id"] == query["_id"]:
                replacement = deepcopy(document)
                replacement["_id"] = existing["_id"]
                self.documents[index] = replacement
                return SimpleNamespace(matched_count=1)
        return SimpleNamespace(matched_count=0)


class ApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")

    async def asyncTearDown(self):
        await self.client.aclose()

    async def test_sample_and_rules(self):
        r = await self.client.post("/api/sample")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers["cache-control"], "no-store")
        self.assertNotIn("999941057058", r.text)
        self.assertEqual(len((await self.client.get("/api/rules")).json()), 7)
        self.assertEqual((await self.client.get("/api/health")).json(), {"status": "ok"})

    async def test_upload_and_map(self):
        with patch("app.main.uploads_collection", FakeCollection()):
            r = await self.client.post("/api/validate", content=b"Team\nHR\n",
                                       headers={"X-Column-Map": '{"department":0}'})
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.json()["rows"][0]["values"]["department"], "Human Resources")

    async def test_upload_is_saved_masked_and_can_be_retrieved(self):
        collection = FakeCollection()
        raw = b"Employee ID,Name,Aadhaar\n001,Ada Lovelace,999941057058\n"
        with patch("app.main.uploads_collection", collection):
            response = await self.client.post(
                "/api/validate", content=raw,
                headers={"Content-Type": "text/csv", "X-File-Name": "staff.csv"},
            )
            self.assertEqual(response.status_code, 200)
            upload_id = response.json()["upload_id"]
            serialized = str(collection.documents[0])
            self.assertNotIn("999941057058", serialized)
            self.assertIn("XXXX-XXXX-7058", serialized)
            self.assertEqual(len(collection.documents), 1)

            listing = await self.client.get("/api/uploads")
            self.assertEqual(listing.status_code, 200)
            self.assertEqual(listing.json()[0]["upload_id"], upload_id)

            retrieved = await self.client.get("/api/uploads/" + upload_id)
            self.assertEqual(retrieved.status_code, 200)
            self.assertEqual(retrieved.json()["filename"], "staff.csv")
            self.assertEqual(retrieved.json()["report"]["source_preview"]["rows"][0]["values"][2],
                             "XXXX-XXXX-7058")

            updated = await self.client.post(
                "/api/validate", content=raw,
                headers={"Content-Type": "text/csv", "X-File-Name": "staff.csv", "X-Upload-Id": upload_id},
            )
            self.assertEqual(updated.json()["upload_id"], upload_id)
            self.assertEqual(len(collection.documents), 1)

    async def test_bad_requests_return_safe_errors(self):
        for mapping in ("null", "[]", "{", '{"name":10000}'):
            response = await self.client.post("/api/validate", content=b"a,b\nx,y\n", headers={"X-Column-Map": mapping})
            self.assertEqual(response.status_code, 400)
        self.assertEqual((await self.client.post("/api/validate", content=b"x" * (MAX_BYTES + 1))).status_code, 413)
        self.assertEqual((await self.client.post("/api/validate", content=b"")).status_code, 400)
