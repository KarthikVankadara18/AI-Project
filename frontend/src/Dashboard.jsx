import React, { useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine, ArrowRight, ChartNoAxesColumn, CheckCheck, ChevronDown, ChevronLeft,
  ChevronRight, ChevronUp, CircleAlert, CircleCheck, ClipboardList, FileSearch, Files,
  FileWarning, ListFilter, ScanLine, Search, ShieldCheck, TrendingUp, X,
} from "lucide-react";
import { Dialog, FieldIcon } from "./Shared.jsx";
import { downloadCsv, fields, fieldLabel } from "./report.js";

const number = new Intl.NumberFormat("en-US");
const pageSize = 10;

function Metrics({ summary }) {
  const cards = [
    ["Records checked", number.format(summary.total), "Data rows in this file", Files, "slate"],
    ["Clean records", number.format(summary.clean), "Ready to export", CircleCheck, "green"],
    ["Need review", number.format(summary.review), number.format(summary.issues) + " validation issues", FileWarning, "amber"],
    ["Pass rate", summary.pass_rate === null ? "—" : summary.pass_rate + "%", "Clean records / total", TrendingUp, "teal"],
  ];
  return <section className="metrics" aria-label="Health summary">{cards.map(([label, value, note, Icon, tone]) =>
    <article key={label} className={"metric " + tone}><div><h2>{label}</h2><span className="metric-icon"><Icon size={18}/></span></div>
      <strong>{value}</strong><p>{note}</p></article>)}</section>;
}

function Departments({ items }) {
  const [expanded, setExpanded] = useState(false);
  const maximum = items.reduce((n, d) => Math.max(n, d.clean + d.review), 1);
  const visible = expanded ? items : items.slice(0, 6);
  return <section className="panel chart-panel">
    <div className="chart-head"><div className="section-heading"><ChartNoAxesColumn size={19}/><h2>Department breakdown</h2></div>
      <div className="legend"><span><i className="clean-dot"/>Clean</span><span><i className="review-dot"/>Review</span></div></div>
    {items.length ? <div className="bar-list">{visible.map((d) => <div key={d.name} className="bar-row" aria-label={d.name + ": " + d.clean + " clean, " + d.review + " need review"}>
      <span className="bar-name" title={d.name}>{d.name}</span>
      <div className="bar-track" title={d.clean + " clean · " + d.review + " need review"}>
        <span className="bar-clean" style={{ width: (d.clean * 100 / maximum) + "%" }}/>
        <span className="bar-review" style={{ width: (d.review * 100 / maximum) + "%" }}/>
      </div><b>{number.format(d.clean + d.review)}</b>
    </div>)}</div> : <p className="empty-chart">No departments to display.</p>}
    {items.length > 6 && <button className="text-btn more" onClick={() => setExpanded(!expanded)}>{expanded ? "Show fewer departments" : "Show all " + items.length + " departments"} {expanded ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button>}
  </section>;
}

function IssueTypes({ counts, onSelect }) {
  const [expanded, setExpanded] = useState(false);
  const pairs = Object.entries(counts);
  const visible = expanded ? pairs : pairs.slice(0, 4);
  return <section className="panel issues-panel">
    <div className="chart-head"><div className="section-heading"><ListFilter size={19}/><h2>Issues by field</h2></div><span className="muted type-note">Occurrences</span></div>
    {pairs.length ? <div className="issue-list">{visible.map(([key, count]) => <button key={key} onClick={() => onSelect(key)} title={"Show records with " + fieldLabel(key) + " issues"}>
      <span><FieldIcon field={key} size={15}/>{fieldLabel(key)}</span><span><b>{number.format(count)}</b><ChevronRight size={14}/></span></button>)}</div> :
      <div className="all-clear"><CheckCheck size={23}/><strong>No validation issues</strong></div>}
    {pairs.length > 4 && <button className="text-btn more" onClick={() => setExpanded(!expanded)}>{expanded ? "Show fewer fields" : "Show all " + pairs.length + " fields"} {expanded ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button>}
  </section>;
}

function Status({ issues }) {
  return issues.length ? <span className="status flagged"><CircleAlert size={13}/> Needs review</span> :
    <span className="status good"><CircleCheck size={13}/> Clean</span>;
}

function RecordDetail({ row, onClose }) {
  return <Dialog title={"CSV row " + row.row} subtitle={row.values.name || "Name missing"} onClose={onClose} wide>
    <div className="detail-body"><Status issues={row.issues}/>
      <dl className="detail-values">{Object.entries(fields).map(([key, label]) => <div key={key}><dt>{label}</dt>
        <dd className={key === "aadhaar" ? "masked-value" : ""}>{row.values[key] || <em>Missing</em>}</dd></div>)}</dl>
      {row.issues.length > 0 && <section className="reason-section"><h3>Validation reasons <span>{row.issues.length}</span></h3>
        <ul>{row.issues.map((issue) => <li key={issue.field + issue.reason}><CircleAlert size={16}/><div><strong>{fieldLabel(issue.field)}</strong><p>{issue.reason}</p></div></li>)}</ul></section>}
    </div>
    <div className="dialog-actions"><button className="btn" onClick={onClose}>Close</button></div>
  </Dialog>;
}

function SchemaNotice({ schema, onMap }) {
  if (!schema.missing.length && !schema.unused.length) return null;
  const ambiguous = new Set(schema.ambiguous);
  const missing = schema.missing.filter((k) => !ambiguous.has(k));
  const unused = schema.unused.map((i) => schema.headers[i]);
  const parts = [];
  if (missing.length) parts.push("Unmapped required fields: " + missing.map(fieldLabel).join(", ") + ".");
  if (ambiguous.size) parts.push("Multiple columns match " + [...ambiguous].map(fieldLabel).join(", ") + ".");
  if (unused.length) parts.push("Unused columns (" + unused.length + "): " + unused.slice(0, 5).join(", ") + (unused.length > 5 ? ", …" : "") + ".");
  return <div className={"notice schema-notice " + (schema.missing.length ? "warn" : "")}>
    {schema.missing.length ? <CircleAlert size={18}/> : <ScanLine size={18}/>}
    <div><strong>{schema.missing.length ? "Check column mapping" : "Additional columns found"}</strong><p>{parts.join(" ")}</p></div>
    {onMap && <button className="text-btn" onClick={onMap}>Map columns <ArrowRight size={14}/></button>}
  </div>;
}

function SourcePreview({ preview }) {
  if (!preview) return null;
  return <section className="panel source-preview">
    <div className="records-head"><div className="section-heading"><FileSearch size={19}/><h2>Uploaded data preview</h2></div>
      <span className="muted type-note">First {preview.rows.length} of {preview.total} rows · sensitive numbers masked</span></div>
    <div className="table-scroll"><table><thead><tr><th>CSV row</th>
      {preview.headers.map((header, index) => <th key={index}>{header}</th>)}</tr></thead>
      <tbody>{preview.rows.map((row) => <tr key={row.row}><td className="row-num">{row.row}</td>
        {row.values.map((value, index) => <td key={index}>{value || <em>Blank</em>}</td>)}</tr>)}</tbody></table></div>
  </section>;
}

export default function Dashboard({ report, onMap }) {
  const [scope, setScope] = useState("all");
  const [criterion, setCriterion] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState(null);
  const [exportNote, setExportNote] = useState("");
  const section = useRef(null);
  const { summary, rows, schema } = report;
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return rows.filter((row) => {
      if ((scope === "clean" && row.issues.length) || (scope === "review" && !row.issues.length)) return false;
      if (criterion && !row.issues.some((i) => i.field === criterion)) return false;
      return !q || [row.values.name, row.values.employee_id, row.values.department].some((v) => v.toLocaleLowerCase().includes(q));
    });
  }, [rows, scope, criterion, query]);
  function exportFile(kind) {
    downloadCsv(report, kind);
    const clean = kind === "clean";
    const filename = clean ? "clean_records.csv" : "error_report.csv";
    const count = clean ? summary.clean : summary.review;
    setExportNote(filename + " generated with " + number.format(count) + (count === 1 ? " record." : " records."));
  }
  function selectScope(next) { setScope(next); setPage(0); setCriterion(""); }
  function selectIssue(key) {
    setScope("review"); setCriterion(key); setQuery(""); setPage(0);
    section.current?.scrollIntoView({ behavior: "instant", block: "start" });
    section.current?.focus({ preventScroll: true });
  }
  const slice = filtered.slice(page * pageSize, (page + 1) * pageSize);
  return <>
    <SourcePreview preview={report.source_preview}/>
    <SchemaNotice schema={schema} onMap={onMap}/>
    {summary.total === 0 && <div className="notice"><ClipboardList size={17}/>This CSV has a header and no data records. Both exports contain headers only.</div>}
    <Metrics summary={summary}/>
    <div className="chart-grid"><Departments items={report.departments}/><IssueTypes counts={report.issue_counts} onSelect={selectIssue}/></div>
    <section className="panel records" ref={section} tabIndex={-1} aria-labelledby="records-title">
      <div className="records-head"><div className="section-heading"><ClipboardList size={20}/><h2 id="records-title">Record review</h2></div>
        <div className="actions"><button className="btn small clean-export" onClick={() => exportFile("clean")}><ArrowDownToLine size={15}/> Clean Records CSV</button>
          <button className="btn small" onClick={() => exportFile("errors")}><ArrowDownToLine size={15}/> Error Report CSV</button></div></div>
      {exportNote && <p role="status" className="export-note"><CircleCheck size={14}/>{exportNote}</p>}
      <div className="filters"><div role="group" aria-label="Filter records" className="scope-buttons">
        {[["all", "All rows", summary.total], ["review", "Need review", summary.review], ["clean", "Clean", summary.clean]].map(([key, label, n]) =>
          <button aria-pressed={scope === key} onClick={() => selectScope(key)} key={key} className={scope === key ? "selected" : ""}>{label}<b>{number.format(n)}</b></button>)}
        </div>
        <label className="search"><Search size={15}/><input value={query} placeholder="Search name, ID, department" aria-label="Search records" onChange={(e) => { setQuery(e.target.value); setPage(0); }}/></label>
      </div>
      {criterion && <div className="criterion"><button onClick={() => { setCriterion(""); setPage(0); }}>{fieldLabel(criterion)} issues <X size={13}/></button></div>}
      <div className="table-scroll"><table><thead><tr><th>CSV row</th><th>Employee</th><th>Department</th><th>Aadhaar <ShieldCheck size={12}/></th><th>Status</th><th><span className="sr-only">Review record</span></th></tr></thead>
        <tbody>{slice.map((row) => <tr key={row.row}><td className="row-num">{row.row}</td>
          <td><strong>{row.values.name || "Name missing"}</strong><small>{row.values.employee_id || "ID missing"}</small></td>
          <td>{row.values.department || <em>Missing</em>}</td><td className="masked-value">{row.values.aadhaar || <em>Missing</em>}</td>
          <td><Status issues={row.issues}/></td><td className="detail-cell"><button className="icon-btn" aria-label={"View CSV row " + row.row} title="View row details" onClick={() => setDetail(row)}><ChevronRight size={18}/></button></td>
        </tr>)}</tbody></table></div>
      {slice.length === 0 && <div className="no-results"><FileSearch size={24}/><strong>{summary.total === 0 ? "No data rows in this file" : "No matching records"}</strong>
        {summary.total > 0 && <button className="text-btn" onClick={() => { selectScope("all"); setQuery(""); }}>Clear filters</button>}</div>}
      <div className="pagination"><span>{filtered.length ? (page * pageSize + 1) + "–" + Math.min((page + 1) * pageSize, filtered.length) + " of " + number.format(filtered.length) + " records" : "0 records"}</span>
        <div><button className="icon-btn" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={17}/></button>
          <button className="icon-btn" aria-label="Next page" disabled={(page + 1) * pageSize >= filtered.length} onClick={() => setPage(page + 1)}><ChevronRight size={17}/></button></div></div>
    </section>
    {detail && <RecordDetail row={detail} onClose={() => setDetail(null)}/>}
  </>;
}
