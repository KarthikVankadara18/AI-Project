import React, { forwardRef, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, FileSearch, Search, X } from "lucide-react";
import { Avatar, Button, Card, CardHeader, IconButton, StatusBadge } from "../../components/ui";
import { PAGE_SIZE, SCOPES, fieldLabel } from "../../lib/constants.js";
import { formatNumber } from "../../lib/format.js";
import { RecordDetail } from "./RecordDetail.jsx";

const VISIBLE_REASONS = 2;

function Reasons({ issues, onMore }) {
  if (!issues.length) return <span className="dash">—</span>;
  return (
    <ul className="reason-list">
      {issues.slice(0, VISIBLE_REASONS).map((issue) => (
        <li key={issue.field + issue.reason}><b data-field={issue.field}>{fieldLabel(issue.field)}</b><span>{issue.reason}</span></li>
      ))}
      {issues.length > VISIBLE_REASONS && <li><Button variant="link" onClick={onMore}>+{issues.length - VISIBLE_REASONS} more</Button></li>}
    </ul>
  );
}

export const RecordsTable = forwardRef(function RecordsTable({ summary, filters }, ref) {
  const [detail, setDetail] = useState(null);
  const { scope, field, query, page, filtered, pageRows } = filters;
  const tabs = [
    [SCOPES.REVIEW, "Need review", summary.review],
    [SCOPES.CLEAN, "Clean", summary.clean],
    [SCOPES.ALL, "All rows", summary.total],
  ];
  return (
    <Card className="records" ref={ref} tabIndex={-1} aria-labelledby="records-title">
      <CardHeader icon={ClipboardList} title="Record review" id="records-title"
        aside={<label className="search"><Search size={16} />
          <input value={query} placeholder="Search name, ID or department" aria-label="Search records" onChange={(e) => filters.setQuery(e.target.value)} /></label>} />
      <div className="filters">
        <div role="group" aria-label="Filter records" className="tabs">
          {tabs.map(([key, label, n]) => (
            <button key={key} aria-pressed={scope === key} className={scope === key ? "selected" : ""} onClick={() => filters.selectScope(key)}>
              {label}<b>{formatNumber(n)}</b></button>
          ))}
        </div>
        {field && <button className="filter-pill" onClick={filters.clearField}>{fieldLabel(field)} issues <X size={13} /></button>}
      </div>

      <div className="table-scroll">
        <table className="records-table">
          <thead><tr><th>Row</th><th>Employee</th><th>Department</th><th>Aadhaar</th><th>Status</th><th>What’s wrong</th><th><span className="sr-only">Details</span></th></tr></thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={row.row} className={row.issues.length ? "is-flagged" : ""}>
                <td className="num">{row.row}</td>
                <td><div className="person"><Avatar name={row.values.name} />
                  <div><strong>{row.values.name || <em>Name missing</em>}</strong><small>{row.values.employee_id || "ID missing"}</small></div></div></td>
                <td className="dept">{row.values.department || <em>Missing</em>}</td>
                <td className="mono">{row.values.aadhaar || <em>Missing</em>}</td>
                <td><StatusBadge clean={row.issues.length === 0} /></td>
                <td className="reasons-cell"><Reasons issues={row.issues} onMore={() => setDetail(row)} /></td>
                <td className="detail-cell"><IconButton label={`View CSV row ${row.row}`} onClick={() => setDetail(row)}><ChevronRight size={18} /></IconButton></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pageRows.length === 0 && (
        <div className="empty-state"><FileSearch size={28} />
          <strong>{summary.total === 0 ? "No data rows in this file" : "No matching records"}</strong>
          {summary.total > 0 && <Button variant="link" onClick={filters.reset}>Clear filters</Button>}</div>
      )}

      <div className="pagination">
        <span>{filtered.length ? `${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, filtered.length)} of ${formatNumber(filtered.length)} records` : "0 records"}</span>
        <div>
          <IconButton label="Previous page" disabled={!filters.hasPrev} onClick={filters.prev}><ChevronLeft size={17} /></IconButton>
          <IconButton label="Next page" disabled={!filters.hasNext} onClick={filters.next}><ChevronRight size={17} /></IconButton>
        </div>
      </div>
      {detail && <RecordDetail row={detail} onClose={() => setDetail(null)} />}
    </Card>
  );
});
