import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CircleAlert, Columns3, Database, FileSpreadsheet,
  FileUp, FlaskConical, Layers3, LayoutDashboard, ListChecks, LoaderCircle, LockKeyhole,
  RefreshCw, ShieldCheck, Upload, X,
} from "lucide-react";
import Dashboard from "./Dashboard.jsx";
import { Dialog, FieldIcon } from "./Shared.jsx";
import { fields, getSavedUpload, listSavedUploads, safeFilename, validateSource } from "./report.js";

const sample = { kind: "sample", name: "sample_messy.csv" };

function Welcome({ onChoose, onFile, onSample, onRules, busy }) {
  const [dragging, setDragging] = useState(false);
  return <>
    <div className="page-heading"><div><h1>Validation workspace</h1>
      <p>Check onboarding data before it reaches your HR system.</p></div></div>
    <div className="welcome-grid">
      <section className="panel upload-panel">
        <div className="section-heading"><FileUp size={21}/><h2>Upload a CSV</h2></div>
        <p>Choose an onboarding file from your device.</p>
        <div className={"dropzone" + (dragging ? " dragging" : "")}
          onDragOver={(e) => { e.preventDefault(); if (!busy) setDragging(true); }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
          onDrop={(e) => { e.preventDefault(); setDragging(false); if (!busy && e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); }}>
          <span className="upload-symbol"><Upload size={30} strokeWidth={1.6}/></span>
          <strong>{dragging ? "Drop to validate" : "Drop your CSV here"}</strong>
          <span>CSV or TSV · Up to 2 MiB</span>
          <button className="btn primary" disabled={busy} onClick={onChoose}>Choose file <ArrowRight size={16}/></button>
        </div>
      </section>
      <section className="sample-panel">
        <div className="sample-icon"><FlaskConical size={22}/></div>
        <h2>Try the sample file</h2>
        <p>Explore a fictional onboarding batch with common data issues.</p>
        <div className="sample-file"><FileSpreadsheet size={19}/><div><strong>sample_messy.csv</strong><span>18 records · 7 columns</span></div></div>
        <button className="btn sample-btn" onClick={onSample} disabled={busy}>Load Sample Messy CSV <ArrowRight size={16}/></button>
      </section>
    </div>
    <section className="panel fields-panel">
      <div className="inline-title"><div><h2>Fields we check</h2><p>Common column names are matched automatically. You can adjust the mapping after upload.</p></div>
        <button className="text-btn" onClick={onRules}>View rules <ArrowRight size={15}/></button></div>
      <div className="field-chips">{Object.entries(fields).map(([key, label]) => <span key={key}><FieldIcon field={key}/>{label}</span>)}</div>
    </section>
  </>;
}

function Rules({ onBack }) {
  const [rules, setRules] = useState([]);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    fetch("/api/rules", { signal: controller.signal }).then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    }).then(setRules).catch((e) => { if (e.name !== "AbortError") setError(true); });
    return () => controller.abort();
  }, [attempt]);
  return <>
    <div className="page-heading"><div><h1>Validation rules</h1><p>How each field is checked and cleaned before export.</p></div>
      <button className="btn" onClick={onBack}><ArrowLeft size={16}/> Workspace</button></div>
    <section className="panel rules-panel">
      {error ? <div role="alert">Could not load the rules. <button className="text-btn" onClick={() => setAttempt(attempt + 1)}>Retry</button></div> :
        rules.length === 0 ? <p aria-live="polite">Loading rules…</p> : rules.map((rule) => (
          <div className="rule-item" key={rule.key}><span className="rule-icon"><FieldIcon field={rule.key} size={20}/></span>
            <div><h3>{rule.label}</h3><p>{rule.description}</p></div></div>
        ))}
    </section>
  </>;
}

function Mapper({ report, busy, onClose, onApply }) {
  const { schema } = report;
  const [draft, setDraft] = useState(schema.mapping);
  const [error, setError] = useState("");
  const chosen = Object.values(draft).filter((v) => v !== null);
  const duplicates = new Set(chosen).size !== chosen.length;
  return <Dialog title="Map columns" subtitle="Match each required field to one column in your CSV." onClose={busy ? () => {} : onClose}>
    <form onSubmit={async (e) => {
      e.preventDefault();
      if (duplicates) return;
      setError("");
      try { await onApply(draft); } catch (e) { setError(e.message); }
    }}>
      <div className="mapping-list">{Object.entries(fields).map(([key, label]) => <label key={key}>
        <span><FieldIcon field={key}/>{label}</span>
        <select disabled={busy} value={draft[key] ?? ""} onChange={(e) => setDraft({ ...draft, [key]: e.target.value === "" ? null : Number(e.target.value) })}>
          <option value="">Unmapped</option>
          {schema.headers.map((header, i) => <option key={i} value={i}>{i + 1}. {header}</option>)}
        </select>
      </label>)}</div>
      {(duplicates || error) && <div className="notice warn compact" role="alert"><CircleAlert size={18}/>{duplicates ? "Each source column can be used only once." : error}</div>}
      <div className="dialog-actions"><button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className="btn primary" disabled={busy || duplicates}>{busy ? <LoaderCircle className="spin" size={16}/> : <Check size={16}/>} Apply mapping</button></div>
    </form>
  </Dialog>;
}

function SavedUploads({ refreshKey, busy, onOpen }) {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listSavedUploads().then((items) => {
      if (active) setUploads(items);
    }).catch((err) => {
      if (active) setError(err.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [refreshKey, attempt]);
  return <section className="panel saved-uploads">
    <div className="records-head"><div className="section-heading"><Database size={19}/><h2>Saved uploads</h2></div>
      <button className="text-btn" onClick={() => setAttempt((value) => value + 1)} disabled={loading || busy}>
        <RefreshCw size={14}/> Refresh
      </button></div>
    {loading ? <p className="saved-upload-message">Loading saved uploads…</p> :
      error ? <div className="notice error saved-upload-error" role="alert">{error}</div> :
        uploads.length ? <div className="saved-upload-list">{uploads.map((upload) =>
          <div className="saved-upload-row" key={upload.upload_id}>
            <div><strong>{upload.filename}</strong><span>{new Date(upload.uploaded_at).toLocaleString()} · {upload.summary.total} records</span></div>
            <button className="btn small" disabled={busy} onClick={() => onOpen(upload.upload_id)}>Open from MongoDB</button>
          </div>)}</div> :
          <p className="saved-upload-message">No uploads have been saved yet. Upload a CSV to store it in MongoDB.</p>}
  </section>;
}

export default function App() {
  const [page, setPage] = useState("workspace");
  const [report, setReport] = useState(null);
  const [source, setSource] = useState(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [error, setError] = useState("");
  const [historyVersion, setHistoryVersion] = useState(0);
  const lock = useRef(false);
  const fileInput = useRef(null);

  function navigate(next) {
    setPage(next);
    window.scrollTo(0, 0);
  }
  async function run(next, mapping, fromMapper = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await validateSource(next, mapping);
      setReport(result);
      setSource(next.kind === "upload" ? { ...next, upload_id: result.upload_id } : next);
      if (next.kind === "upload") setHistoryVersion((version) => version + 1);
      setMapOpen(false);
      setRevision((n) => n + 1);
      navigate("workspace");
    } catch (err) {
      if (fromMapper) throw err;
      setError(err.message);
      navigate("workspace");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function loadFile(file) {
    if (!file || lock.current) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("The file exceeds the 2 MiB upload limit.");
      return;
    }
    run({ kind: "upload", file, name: safeFilename(file.name) });
  }
  function clearFile() {
    setReport(null);
    setSource(null);
    setError("");
    navigate("workspace");
  }
  async function openSavedUpload(uploadId) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const saved = await getSavedUpload(uploadId);
      setReport(saved.report);
      setSource({ kind: "saved", name: saved.filename, upload_id: saved.upload_id });
      setRevision((n) => n + 1);
      navigate("workspace");
    } catch (err) {
      setError(err.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return <div className="app-shell">
    <header className="topbar"><div className="top-inner">
      <button aria-label="Rostercheck workspace" className="brand" onClick={() => navigate("workspace")}><span><ListChecks size={24} strokeWidth={2.4}/></span>Rostercheck</button>
      <nav aria-label="Main navigation">
        <button className={page === "workspace" ? "nav-item active" : "nav-item"} aria-current={page === "workspace" ? "page" : undefined} onClick={() => navigate("workspace")}><LayoutDashboard size={16}/> Workspace</button>
        <button className={page === "rules" ? "nav-item active" : "nav-item"} aria-current={page === "rules" ? "page" : undefined} onClick={() => navigate("rules")}><BookOpen size={16}/> Validation rules</button>
      </nav>
      <span className="private-label"><ShieldCheck size={16}/> Aadhaar masked</span>
    </div></header>
    <input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" ref={fileInput} className="file-input" aria-label="Upload onboarding CSV"
      onChange={(e) => { const file = e.target.files[0]; e.target.value = ""; loadFile(file); }}/>
    <main className="main">
      {error && <div className="notice error" role="alert"><CircleAlert size={19}/><div><strong>Upload failed.</strong> {error}{report && " The previous report is still displayed."}</div><button className="icon-btn" onClick={() => setError("")} aria-label="Dismiss error"><X size={16}/></button></div>}
      {busy && <div className="notice" role="status"><LoaderCircle size={17} className="spin"/> Validating records…</div>}
      {page === "rules" ? <Rules onBack={() => navigate("workspace")}/> :
        report ? <><div className="page-heading"><div><h1>Data health dashboard</h1><p>Review onboarding records and export the results.</p></div>
          <div className="actions"><button className="btn" disabled={busy} onClick={() => run(sample)}><FlaskConical size={16}/> Load Sample Messy CSV</button>
            <button className="btn primary" disabled={busy} onClick={() => fileInput.current.click()}><Upload size={16}/> Upload CSV</button></div></div>
          <section className="source-strip" aria-label="Current CSV"><div className="source-name"><span className="source-icon"><FileSpreadsheet size={19}/></span>
              <strong title={source.name}>{source.name}</strong></div>
            <div className="source-details"><span>{7 - report.schema.missing.length} of 7 fields mapped</span><i/> <span>{report.schema.delimiter}-delimited</span>
              {source.kind === "saved" && <><i/><span>Retrieved from MongoDB</span></>}</div>
            <div className="source-actions">{source.kind !== "saved" && <button disabled={busy} className="text-btn" onClick={() => setMapOpen(true)}><Columns3 size={15}/> Map columns</button>}
            <button disabled={busy} className="icon-btn" aria-label="Clear current file" title="Clear current file" onClick={clearFile}><X size={16}/></button></div>
          </section>
          <Dashboard key={revision} report={report} onMap={source.kind === "saved" ? undefined : () => setMapOpen(true)}/>
        </> : <Welcome busy={busy} onChoose={() => fileInput.current.click()} onFile={loadFile} onSample={() => run(sample)} onRules={() => navigate("rules")}/>}
      {page === "workspace" && <SavedUploads refreshKey={historyVersion} busy={busy} onOpen={openSavedUpload}/>}
    </main>
    <footer><div><span><Layers3 size={15}/> Rostercheck</span><span><LockKeyhole size={13}/> Uploaded data is stored with sensitive numbers masked.</span></div></footer>
    {mapOpen && <Mapper report={report} busy={busy} onClose={() => setMapOpen(false)} onApply={(mapping) => run(source, mapping, true)}/>}
  </div>;
}
