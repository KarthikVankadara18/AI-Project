export const fields = {
  employee_id: "Employee ID", name: "Name", email: "Email", phone: "Phone",
  aadhaar: "Aadhaar", date_of_joining: "Date of Joining", department: "Department",
};

export const fieldLabel = (key) => fields[key] || "Row structure";

export function safeFilename(name) {
  return name.replace(/\p{Nd}(?:[\s./-]*\p{Nd}){11,}/gu,
    (match) => "XXXX-XXXX-" + match.replace(/[^\p{Nd}]/gu, "").slice(-4));
}

export async function validateSource(source, mapping) {
  const isSample = source.kind === "sample";
  const headers = { "Content-Type": "text/csv" };
  if (mapping) headers["X-Column-Map"] = JSON.stringify(mapping);
  if (!isSample && source.name) headers["X-File-Name"] = source.name;
  if (!isSample && source.upload_id) headers["X-Upload-Id"] = source.upload_id;
  let response;
  try {
    response = await fetch(isSample ? "/api/sample" : "/api/validate", {
      method: "POST", headers, body: isSample ? undefined : source.file,
    });
  } catch {
    throw new Error("Could not reach the validation service. Check that FastAPI is running and try again.");
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(typeof problem.detail === "string" ? problem.detail : "The service could not process this file.");
  }
  return response.json();
}

async function savedUploadRequest(path) {
  let response;
  try {
    response = await fetch(path);
  } catch {
    throw new Error("Could not reach the service. Check that FastAPI is running.");
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(typeof problem.detail === "string" ? problem.detail : "Could not retrieve saved uploads.");
  }
  return response.json();
}

export function listSavedUploads() {
  return savedUploadRequest("/api/uploads");
}

export function getSavedUpload(uploadId) {
  return savedUploadRequest("/api/uploads/" + encodeURIComponent(uploadId));
}

function quoteCell(value) {
  let text = String(value ?? "");
  // Keep spreadsheet formula prefixes inert, even behind spaces or control characters.
  if (/^\s*[=+@-]|^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function buildCsv(rows, kind) {
  const errors = kind === "errors";
  const keys = Object.keys(fields);
  const heading = keys.map((key) => key === "aadhaar" ? "Aadhaar (masked)" : fields[key]);
  const lines = [errors ? ["CSV row", ...heading, "Issue count", "Error reasons"] : heading];
  for (const row of rows) {
    if ((row.issues.length > 0) !== errors) continue;
    const values = keys.map((key) => row.values[key]);
    const reasons = row.issues.map((issue) => fieldLabel(issue.field) + " — " + issue.reason);
    lines.push(errors ? [row.row, ...values, row.issues.length, reasons.join(" | ")] : values);
  }
  return "\uFEFF" + lines.map((line) => line.map(quoteCell).join(",")).join("\r\n") + "\r\n";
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
