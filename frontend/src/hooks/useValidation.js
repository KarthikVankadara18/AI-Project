import { useCallback, useRef, useState } from "react";
import { getSavedUpload, validateSource } from "../api/client.js";
import { MAX_UPLOAD_BYTES, SAMPLE_SOURCE } from "../lib/constants.js";
import { safeFilename } from "../lib/csv.js";

/**
 * Owns the whole validation session: current report, its source, loading and error state.
 * A ref lock stops overlapping requests (double clicks, drag + click).
 */
export function useValidation() {
  const [report, setReport] = useState(null);
  const [source, setSource] = useState(null);
  const [revision, setRevision] = useState(0);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  const guarded = useCallback(async (task, { rethrow = false } = {}) => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
      return true;
    } catch (err) {
      if (rethrow) throw err;
      setError(err.message);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, []);

  const run = useCallback((next, mapping, options) => guarded(async () => {
    const result = await validateSource(next, mapping);
    setReport(result);
    setSource(next.kind === "upload" ? { ...next, upload_id: result.upload_id } : next);
    if (next.kind === "upload") setHistoryVersion((v) => v + 1);
    setRevision((n) => n + 1);
  }, options), [guarded]);

  const loadSample = useCallback(() => run(SAMPLE_SOURCE), [run]);

  const loadFile = useCallback((file) => {
    if (!file || lock.current) return;
    if (file.size > MAX_UPLOAD_BYTES) { setError("The file exceeds the 2 MiB upload limit."); return; }
    run({ kind: "upload", file, name: safeFilename(file.name) });
  }, [run]);

  const remap = useCallback((mapping) => run(source, mapping, { rethrow: true }), [run, source]);

  const openSaved = useCallback((id) => guarded(async () => {
    const saved = await getSavedUpload(id);
    setReport(saved.report);
    setSource({ kind: "saved", name: saved.filename, upload_id: saved.upload_id });
    setRevision((n) => n + 1);
  }), [guarded]);

  const clear = useCallback(() => { setReport(null); setSource(null); setError(""); }, []);

  return { report, source, revision, historyVersion, busy, error, setError, loadSample, loadFile, remap, openSaved, clear };
}
