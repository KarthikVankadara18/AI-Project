/** App-wide constants. Keep field metadata in one place so UI, CSV export and mapping stay in sync. */

/** Ordered field catalogue. Order drives table, mapper and CSV column order. */
export const FIELDS = Object.freeze({
  employee_id: "Employee ID",
  name: "Name",
  email: "Email",
  phone: "Phone",
  aadhaar: "Aadhaar",
  date_of_joining: "Date of Joining",
  department: "Department",
});

export const FIELD_KEYS = Object.freeze(Object.keys(FIELDS));
export const FIELD_COUNT = FIELD_KEYS.length;

export const fieldLabel = (key) => FIELDS[key] ?? "Row structure";

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const PAGE_SIZE = 10;
export const SAMPLE_SOURCE = Object.freeze({ kind: "sample", name: "sample_messy.csv" });

export const PAGES = Object.freeze({ WORKSPACE: "workspace", RULES: "rules" });
export const SCOPES = Object.freeze({ REVIEW: "review", CLEAN: "clean", ALL: "all" });
