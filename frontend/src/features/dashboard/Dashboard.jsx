import React, { useRef, useState } from "react";
import { Notice } from "../../components/ui";
import { SCOPES } from "../../lib/constants.js";
import { downloadCsv } from "../../lib/csv.js";
import { formatNumber, plural } from "../../lib/format.js";
import { DepartmentChart } from "./DepartmentChart.jsx";
import { IssueBreakdown } from "./IssueBreakdown.jsx";
import { RecordsTable } from "./RecordsTable.jsx";
import { SchemaNotice } from "./SchemaNotice.jsx";
import { SourcePreview } from "./SourcePreview.jsx";
import { VerdictHero } from "./VerdictHero.jsx";
import { useRecordFilters } from "./useRecordFilters.js";

/** Composes the health dashboard. Remount with a new `key` when the report changes. */
export function Dashboard({ report, onMap }) {
  const { summary, rows, schema } = report;
  const filters = useRecordFilters(rows, summary.review ? SCOPES.REVIEW : SCOPES.ALL);
  const [exportNote, setExportNote] = useState("");
  const tableRef = useRef(null);

  function exportFile(kind) {
    downloadCsv(report, kind);
    const clean = kind === "clean";
    const count = clean ? summary.clean : summary.review;
    setExportNote(`${clean ? "clean_records.csv" : "error_report.csv"} downloaded · ${formatNumber(count)} ${plural(count, "record")}`);
  }
  function focusField(key) {
    filters.selectField(key);
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    tableRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className="dashboard">
      <SchemaNotice schema={schema} onMap={onMap} />
      {summary.total === 0 && <Notice>This CSV has a header and no data records. Both exports contain headers only.</Notice>}
      <VerdictHero summary={summary} exportNote={exportNote} onExport={exportFile} />
      <div className="chart-grid">
        <DepartmentChart items={report.departments} />
        <IssueBreakdown counts={report.issue_counts} onSelect={focusField} />
      </div>
      <RecordsTable ref={tableRef} summary={summary} filters={filters} />
      <SourcePreview preview={report.source_preview} />
    </div>
  );
}
