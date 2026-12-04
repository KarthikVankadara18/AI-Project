import test from "node:test";
import assert from "node:assert/strict";
import { buildCsv, safeFilename } from "../src/lib/csv.js";

const clean = { row: 2, values: { employee_id: "0007", name: "Rao", email: "a@example.org",
  phone: "9000000101", aadhaar: "XXXX-XXXX-7058", date_of_joining: "2025-09-10", department: 'Research, "West"' }, issues: [] };
const flagged = { row: 3, values: { ...clean.values, name: " =test", department: "" },
  issues: [{ field: "name", reason: "Use letters." }, { field: "department", reason: "Department is required." }] };

test("clean export includes only clean records, escapes CSV cells, and keeps masking", () => {
  const output = buildCsv([flagged, clean], "clean");
  assert.equal(output.charCodeAt(0), 0xFEFF);
  assert.ok(output.includes('"Research, ""West"""'));
  assert.ok(output.includes('"0007"'));
  assert.ok(output.includes('"XXXX-XXXX-7058"'));
  assert.ok(!output.includes("Use letters"));
  assert.equal(output.trimEnd().split("\r\n").length, 2);
});

test("error export ties all reasons to the source row and neutralizes formula prefixes", () => {
  const output = buildCsv([flagged, clean], "errors");
  assert.ok(output.includes('"3","0007"'));
  assert.ok(output.includes("' =test"));
  assert.ok(output.includes("Name — Use letters. | Department — Department is required."));
  assert.equal(output.trimEnd().split("\r\n").length, 2);
});

test("zero matching rows still export a header", () => {
  for (const kind of ["clean", "errors"]) {
    assert.equal(buildCsv([], kind).trim().split("\r\n").length, 1);
  }
});

test("uploaded filenames redact full Aadhaar-like sequences", () => {
  assert.equal(safeFilename("new-9999-4105-7058.csv"), "new-XXXX-XXXX-7058.csv");
  assert.equal(safeFilename("ordinary.csv"), "ordinary.csv");
});
