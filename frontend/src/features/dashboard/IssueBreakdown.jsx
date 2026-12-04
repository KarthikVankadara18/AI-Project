import React from "react";
import { CheckCheck, ChevronRight, ListFilter } from "lucide-react";
import { Card, CardHeader, FieldIcon } from "../../components/ui";
import { fieldLabel } from "../../lib/constants.js";
import { formatNumber } from "../../lib/format.js";

export function IssueBreakdown({ counts, onSelect }) {
  const entries = Object.entries(counts);
  const top = entries.reduce((n, [, c]) => Math.max(n, c), 1);
  return (
    <Card className="chart-card">
      <CardHeader icon={ListFilter} title="Issues by field" aside={<span className="hint">Click to filter</span>} />
      {entries.length ? (
        <div className="issue-list">
          {entries.map(([key, count], i) => (
            <button key={key} style={{ "--i": i }} data-field={key} onClick={() => onSelect(key)} title={`Show records with ${fieldLabel(key)} issues`}>
              <span className="issue-name"><FieldIcon field={key} tile size={14} />{fieldLabel(key)}</span>
              <span className="issue-bar"><i style={{ width: (count * 100) / top + "%" }} /></span>
              <b>{formatNumber(count)}</b><ChevronRight size={14} />
            </button>
          ))}
        </div>
      ) : <div className="all-clear"><CheckCheck size={26} /><strong>No validation issues</strong></div>}
    </Card>
  );
}
