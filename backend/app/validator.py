"""CSV parsing, header matching and masked report generation."""

import csv
import io
from collections import Counter, defaultdict

from .rules import ALIASES, RULES, clean_field, header_key, redact, trim

MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 10_000
MAX_COLUMNS = 100
MAX_CELL = 4096
DELIMITERS = {",": "Comma", ";": "Semicolon", "\t": "Tab", "|": "Pipe"}
HEADER_LOOKUP = {header_key(alias): field for field, names in ALIASES.items() for alias in names}


class CSVProblem(ValueError):
    """Safe, user-facing input error. Never include a raw cell in a message."""


def decode_csv(blob):
    if len(blob) > MAX_BYTES:
        raise CSVProblem("The file exceeds the 2 MiB upload limit.")
    if not blob:
        raise CSVProblem("The CSV is empty. Add a header row and try again.")
    if blob.startswith((b"PK\x03\x04", b"%PDF", b"\xd0\xcf\x11\xe0")):
        raise CSVProblem("This file is not a text CSV. Export it as CSV and upload it again.")
    if blob.startswith((b"\xff\xfe", b"\xfe\xff")):
        encoding, label = "utf-16", "UTF-16"
    else:
        encoding, label = "utf-8-sig", "UTF-8"
    try:
        text = blob.decode(encoding)
    except UnicodeDecodeError:
        if encoding == "utf-16":
            raise CSVProblem("This UTF-16 file is incomplete. Export it as UTF-8 CSV.") from None
        try:
            text = blob.decode("cp1252")
            label = "Windows-1252"
        except UnicodeDecodeError:
            raise CSVProblem("The text encoding could not be read. Save the CSV as UTF-8.") from None
    if any(ord(c) < 32 and c not in "\t\r\n" for c in text):
        raise CSVProblem("The file contains binary data. Export the spreadsheet as CSV.")
    if not text.strip():
        raise CSVProblem("The CSV is empty. Add a header row and try again.")
    return text, label


def detect_delimiter(text):
    # Score the first meaningful logical record. Ragged data rows must not bias header detection.
    best, score = ",", (-1, -1)
    for delimiter in DELIMITERS:
        reader = csv.reader(io.StringIO(text, newline=""), delimiter=delimiter, strict=True)
        try:
            header = next((r for r in reader if any(c.strip() for c in r)), [])
        except csv.Error:
            continue
        recognized = sum(header_key(c) in HEADER_LOOKUP for c in header)
        candidate = (recognized, len(header))
        if candidate > score:
            best, score = delimiter, candidate
    return best


def map_headers(headers, overrides):
    matches = defaultdict(list)
    for index, column in enumerate(headers):
        field = HEADER_LOOKUP.get(header_key(trim(column)))
        if field:
            matches[field].append(index)
    mapping = {field: matches[field][0] if len(matches[field]) == 1 else None for field in RULES}
    if not isinstance(overrides, dict) or not overrides.keys() <= RULES.keys():
        raise CSVProblem("The column map contains an unknown field.")
    for field, index in overrides.items():
        if index is not None and (type(index) is not int or not 0 <= index < len(headers)):
            raise CSVProblem("A mapped column is outside the file. Choose an available column.")
        mapping[field] = index
    assigned = [idx for idx in mapping.values() if idx is not None]
    if len(assigned) != len(set(assigned)):
        raise CSVProblem("A source column can be assigned to only one field.")
    missing = [f for f, i in mapping.items() if i is None]
    ambiguous = [f for f in missing if len(matches[f]) > 1 and f not in overrides]
    return {
        "headers": [redact(trim(h))[:100] or f"Untitled column {i + 1}" for i, h in enumerate(headers)],
        "mapping": mapping, "missing": missing, "ambiguous": ambiguous,
        "unused": [i for i in range(len(headers)) if i not in assigned],
    }


def make_report(blob, overrides=None, include_source_data=False):
    text, encoding = decode_csv(blob)
    delimiter = detect_delimiter(text)
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delimiter, strict=True)
    schema, rows = None, []
    id_groups = defaultdict(list)
    dept_names = {}
    source_rows = []
    aadhaar_aliases = {header_key(alias) for alias in ALIASES["aadhaar"]}
    try:
        for record_no, cells in enumerate(reader, start=1):
            if len(cells) > MAX_COLUMNS or any(len(c) > MAX_CELL for c in cells):
                raise CSVProblem("The CSV exceeds 100 columns or 4,096 characters in a cell.")
            # Empty physical lines are skipped. A row of delimiters is a real, empty record.
            if not cells or (len(cells) == 1 and not cells[0].strip()):
                continue
            if schema is None:
                schema = map_headers(cells, {} if overrides is None else overrides)
                aadhaar_columns = {
                    index for index, header in enumerate(cells)
                    if header_key(trim(header)) in aadhaar_aliases
                }
                if schema["mapping"]["aadhaar"] is not None:
                    aadhaar_columns.add(schema["mapping"]["aadhaar"])
                continue
            if len(rows) >= MAX_ROWS:
                raise CSVProblem("Use a CSV with at most 10,000 data records.")
            values, issues = {}, []
            expected = len(schema["headers"])
            if len(cells) != expected:
                issues.append({"field": "row", "reason": f"Expected {expected} cells and found {len(cells)}. Check delimiters or missing cells."})
            source_values = []
            for index, cell in enumerate(cells):
                value = trim(cell)
                if index in aadhaar_columns:
                    value, _ = clean_field("aadhaar", value)
                else:
                    value = redact(value)
                source_values.append(value)
            source_rows.append({"row": record_no, "values": source_values})
            for field, index in schema["mapping"].items():
                if index is None:
                    value = ""
                    reason = ("Multiple matching columns. Select one in Map columns." if field in schema["ambiguous"]
                              else "No source column is mapped to this required field.")
                else:
                    value, reason = clean_field(field, cells[index] if index < len(cells) else "")
                if field == "employee_id" and value:
                    id_groups[value.casefold()].append(len(rows))
                if field == "department" and value:
                    value = dept_names.setdefault(value.casefold(), redact(value))
                values[field] = redact(value)
                if reason:
                    issues.append({"field": field, "reason": reason})
            rows.append({"row": record_no, "values": values, "issues": issues})
    except csv.Error:
        raise CSVProblem("The CSV has invalid quoting or an oversized cell. Check quotes and delimiters, then try again.") from None
    if schema is None:
        raise CSVProblem("No header row was found.")
    for group in id_groups.values():
        if len(group) > 1:
            for index in group:
                rows[index]["issues"].append({"field": "employee_id", "reason": f"The same employee ID appears in {len(group)} records."})

    clean = 0
    issues_by_field = Counter()
    departments = defaultdict(lambda: {"clean": 0, "review": 0})
    for row in rows:
        issues = row["issues"]
        clean += not issues
        label = row["values"]["department"] or "(Missing)"
        departments[label]["review" if issues else "clean"] += 1
        issues_by_field.update(issue["field"] for issue in issues)
    total = len(rows)
    schema.update({"encoding": encoding, "delimiter": DELIMITERS[delimiter]})
    report = {
        "schema": schema,
        "source_preview": {"headers": schema["headers"], "rows": source_rows[:10], "total": total},
        "summary": {"total": total, "clean": clean, "review": total - clean, "issues": sum(issues_by_field.values()),
                    "pass_rate": round(clean * 100 / total, 1) if total else None},
        "departments": [{"name": name, **counts} for name, counts in sorted(
            departments.items(), key=lambda item: (-sum(item[1].values()), item[0].casefold()))],
        "issue_counts": dict(issues_by_field.most_common()), "rows": rows,
    }
    if include_source_data:
        report["source_data"] = {"headers": schema["headers"], "rows": source_rows}
    return report
