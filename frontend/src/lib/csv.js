import { FIELD_KEYS, FIELDS, fieldLabel } from "./constants.js";

/** Masks long digit runs in a filename so an Aadhaar-like name is never displayed or sent. */
export function safeFilename(name) {
  return name.replace(/\p{Nd}(?:[\s./-]*\p{Nd}){11,}/gu,
    (match) => "XXXX-XXXX-" + match.replace(/[^\p{Nd}]/gu, "").slice(-4));
}

function quoteCell(value) {
  let text = String(value ?? "");
  // Keep spreadsheet formula prefixes inert, even behind spaces or control characters.
  if (/^\s*[=+@-]|^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

/**
 * Build a CSV for either export. Rows come from the already-masked API report,
 * so the file can never contain a raw Aadhaar number.
 * @param {Array} rows report rows
 * @param {"clean"|"errors"} kind
 */
export function buildCsv(rows, kind) {
  const errors = kind === "errors";
  const heading = FIELD_KEYS.map((key) => (key === "aadhaar" ? "Aadhaar (masked)" : FIELDS[key]));
  const lines = [errors ? ["CSV row", ...heading, "Issue count", "Error reasons"] : heading];
  for (const row of rows) {
    if ((row.issues.length > 0) !== errors) continue;
    const values = FIELD_KEYS.map((key) => row.values[key]);
    const reasons = row.issues.map((issue) => fieldLabel(issue.field) + " — " + issue.reason);
    lines.push(errors ? [row.row, ...values, row.issues.length, reasons.join(" | ")] : values);
  }
  return "﻿" + lines.map((line) => line.map(quoteCell).join(",")).join("\r\n") + "\r\n";
}

export function downloadCsv(report, kind) {
  const blob = new Blob([buildCsv(report.rows, kind)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = kind === "errors" ? "error_report.csv" : "clean_records.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
