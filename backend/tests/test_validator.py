import csv
import io
import json
import unittest
from pathlib import Path

from app.rules import clean_field, valid_checksum
from app.validator import CSVProblem, MAX_BYTES, make_report

DATA = Path(__file__).resolve().parents[2] / "data"
HEADER = ["Employee ID", "Name", "Email", "Phone", "Aadhaar", "Date of Joining", "Department"]
ROW = ["0017", "सिया राव", "siya@EXAMPLE.ORG", "+91 90000-00101", "9999 4105 7058", "29 Feb 2024", " HR "]


def csv_bytes(rows, delimiter=",", encoding="utf-8"):
    out = io.StringIO(newline="")
    csv.writer(out, delimiter=delimiter).writerows(rows)
    return out.getvalue().encode(encoding)


class ValidatorTests(unittest.TestCase):
    def test_sample_contract_and_breakdown(self):
        r = make_report((DATA / "sample_messy.csv").read_bytes())
        self.assertEqual(r["summary"], {"total": 18, "clean": 10, "review": 8, "issues": 11, "pass_rate": 55.6})
        for key in ("clean", "review"):
            self.assertEqual(sum(d[key] for d in r["departments"]), r["summary"][key])
        self.assertEqual(sum(r["issue_counts"].values()), r["summary"]["issues"])

    def test_normalizes_without_losing_id_or_unicode(self):
        r = make_report(csv_bytes([HEADER, ROW]))
        self.assertEqual(r["summary"]["clean"], 1)
        values = r["rows"][0]["values"]
        self.assertEqual(list(values.values()), ["0017", "सिया राव", "siya@example.org", "9000000101",
                                                "XXXX-XXXX-7058", "2024-02-29", "Human Resources"])

    def test_source_data_is_previewable_and_masks_aadhaar_before_storage(self):
        raw_number = "999941057058"
        report = make_report(csv_bytes([HEADER + ["Notes"], ROW + ["extra"]]), include_source_data=True)
        stored = json.dumps(report["source_data"])
        self.assertIn("XXXX-XXXX-7058", stored)
        self.assertNotIn(raw_number, stored)
        self.assertEqual(report["source_preview"]["total"], 1)
        self.assertEqual(report["source_preview"]["headers"][-1], "Notes")
        self.assertEqual(report["source_preview"]["rows"][0]["values"][-1], "extra")

    def test_checksum_and_format(self):
        self.assertTrue(valid_checksum("999941057058"))
        for raw in ("999941057059", "199941057058", "1234", "XXXX-XXXX-7058", "99994105-7058"):
            with self.subTest(raw=raw):
                display, reason = clean_field("aadhaar", raw)
                self.assertTrue(reason)
                self.assertTrue(display.startswith("XXXX-XXXX-"))
        self.assertEqual(clean_field("aadhaar", "1234")[0], "XXXX-XXXX-XXXX")
        self.assertEqual(clean_field("aadhaar", "999941057059")[0], "XXXX-XXXX-7059")

    def test_reuploaded_masked_exports_get_a_specific_reason(self):
        header = ["Aadhaar (masked)" if k == "Aadhaar" else k for k in HEADER]
        masked_row = [*ROW[:4], "XXXX-XXXX-7058", *ROW[5:]]
        report = make_report(csv_bytes([header, masked_row]))
        self.assertFalse(report["schema"]["missing"])
        self.assertIn("already masked", report["rows"][0]["issues"][0]["reason"])
        self.assertEqual(report["rows"][0]["values"]["aadhaar"], "XXXX-XXXX-7058")

    def test_all_duplicate_members_and_multifield_errors(self):
        other = [" 0017 ", "Anu 2", "bad..name@example.org", "981234567", "broken", "31/02/2025", " "]
        r = make_report(csv_bytes([HEADER, ROW, other, ["", *ROW[1:]]]))
        self.assertEqual(r["summary"]["review"], 3)
        self.assertEqual([i["field"] for i in r["rows"][0]["issues"]], ["employee_id"])
        self.assertEqual(len(r["rows"][1]["issues"]), 7)
        self.assertEqual(r["rows"][2]["issues"][0]["reason"], "Employee ID is required.")

    def test_duplicate_ids_casefold_and_trim(self):
        rows = [[x, *ROW[1:]] for x in ("AbC", " abc ", "ABC")]
        r = make_report(csv_bytes([HEADER] + rows))
        self.assertEqual(r["summary"]["review"], 3)
        self.assertEqual(r["issue_counts"]["employee_id"], 3)

    def test_date_policy(self):
        for value, expected in [("2024-02-29", "2024-02-29"), ("29-02-2024", "2024-02-29"),
                                ("02/29/2024", "2024-02-29"), ("Apr 5, 2025", "2025-04-05"),
                                ("05/05/2025", "2025-05-05"), ("2029-01-20", "2029-01-20")]:
            self.assertEqual(clean_field("date_of_joining", value), (expected, None))
        for value in ("01/02/2025", "31/02/2025", "2023-02-29", "31-12-25", "0/1/0000"):
            self.assertTrue(clean_field("date_of_joining", value)[1])

    def test_missing_extra_unrelated_and_manual_mapping(self):
        for filename in ("edge_custom_headers.csv", "edge_missing_department.csv"):
            r = make_report((DATA / filename).read_bytes())
            self.assertEqual(r["schema"]["missing"], ["department"])
            self.assertEqual(r["summary"]["review"], 2)
        blob = (DATA / "edge_custom_headers.csv").read_bytes()
        r = make_report(blob, {"department": 6})
        self.assertEqual(r["schema"]["delimiter"], "Semicolon")
        self.assertEqual(r["schema"]["unused"], [7])
        self.assertEqual(r["summary"]["clean"], 2)
        self.assertNotIn("April intake", json.dumps(r["rows"]))
        self.assertIn("April intake", json.dumps(r["source_preview"]))
        unrelated = make_report(b"one,two\nx,y\n")
        self.assertEqual(len(unrelated["rows"][0]["issues"]), 7)

    def test_conflicting_aliases_are_not_guessed(self):
        blob = csv_bytes([HEADER + ["UID"], ROW + ["private"]])
        self.assertEqual(make_report(blob)["schema"]["ambiguous"], ["aadhaar"])
        self.assertEqual(make_report(blob, {"aadhaar": 4})["summary"]["clean"], 1)
        for overrides in ({"name": 4, "aadhaar": 4}, {"aadhaar": -1}, {"unknown": 0}, {"name": True}):
            with self.assertRaises(CSVProblem):
                make_report(blob, overrides)

    def test_extra_and_missing_cells_and_blank_records(self):
        raw = csv_bytes([HEADER, [], ROW + ["excluded raw extra value"], ROW[:-1], [""] * 7])
        r = make_report(raw)
        self.assertEqual([x["row"] for x in r["rows"]], [3, 4, 5])
        self.assertEqual(r["issue_counts"]["row"], 2)
        self.assertEqual(len(r["rows"][2]["issues"]), 7)
        self.assertNotIn("excluded raw extra value", json.dumps(r["rows"]))
        self.assertIn("excluded raw extra value", json.dumps(r["source_preview"]))

    def test_quoted_delimiter_multiline_and_utf16(self):
        custom = [*ROW[:-1], "Field,\nServices"]
        for delimiter in (";", "\t", "|", ","):
            r = make_report(csv_bytes([HEADER, custom], delimiter, "utf-16"))
            self.assertEqual(r["summary"]["clean"], 1)
            self.assertEqual(r["rows"][0]["values"]["department"], "Field, Services")
        western = csv_bytes([HEADER, ["002", "André", *ROW[2:4], ROW[4], ROW[5], "IT"]], encoding="cp1252")
        self.assertEqual(make_report(western)["schema"]["encoding"], "Windows-1252")

    def test_header_only_corrupt_and_limits(self):
        report = make_report(csv_bytes([HEADER]))
        self.assertIsNone(report["summary"]["pass_rate"])
        self.assertEqual(report["summary"]["total"], 0)
        for bad in (b"", b"  \n", b"PK\x03\x04", b"a\0b", b'name,email\n"unfinished,x\n',
                    b"x" * (MAX_BYTES + 1), b"x" * 4097, b"Name\n" + b"A\n" * 10001):
            with self.subTest(size=len(bad)):
                with self.assertRaises(CSVProblem):
                    make_report(bad)

    def test_aadhaar_redaction_across_headers_and_other_fields(self):
        number = "999941057058"
        dirty = [number, "9999-4105-7058", f"{number}@example.org", number, number, number, number]
        r = make_report(csv_bytes([HEADER + ["note " + number], dirty + ["private notes"]]))
        result = json.dumps(r)
        for sensitive in (number, "9999-4105-7058"):
            self.assertNotIn(sensitive, result)
        self.assertIn("XXXX-XXXX-7058", result)
        self.assertIn("private notes", json.dumps(r["source_preview"]))


if __name__ == "__main__":
    unittest.main()
