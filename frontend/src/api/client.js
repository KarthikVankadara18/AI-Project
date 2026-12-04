/** Thin API layer. Components never call fetch directly. */

export class ApiError extends Error {}

async function request(path, options, { unreachable, fallback }) {
  let response;
  try {
    response = await fetch(path, options);
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(unreachable);
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new ApiError(typeof problem.detail === "string" ? problem.detail : fallback);
  }
  return response.json();
}

/**
 * Validate an uploaded file or the bundled sample.
 * @param {{kind:"sample"|"upload", file?:File, name?:string, upload_id?:string}} source
 * @param {Record<string, number|null>=} mapping zero-based column indices by field
 */
export function validateSource(source, mapping) {
  const isSample = source.kind === "sample";
  const headers = { "Content-Type": "text/csv" };
  if (mapping) headers["X-Column-Map"] = JSON.stringify(mapping);
  if (!isSample && source.name) headers["X-File-Name"] = source.name;
  if (!isSample && source.upload_id) headers["X-Upload-Id"] = source.upload_id;
  return request(isSample ? "/api/sample" : "/api/validate",
    { method: "POST", headers, body: isSample ? undefined : source.file },
    {
      unreachable: "Could not reach the validation service. Check that FastAPI is running and try again.",
      fallback: "The service could not process this file.",
    });
}

const saved = { unreachable: "Could not reach the service.", fallback: "Could not retrieve saved uploads." };

export const listSavedUploads = () => request("/api/uploads", undefined, saved);
export const getSavedUpload = (id) => request("/api/uploads/" + encodeURIComponent(id), undefined, saved);
export const fetchRules = (signal) => request("/api/rules", { signal }, {
  unreachable: "Could not load the rules.", fallback: "Could not load the rules.",
});
