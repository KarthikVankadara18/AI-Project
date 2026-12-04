import React from "react";
import { CircleAlert } from "lucide-react";
import { Button, Dialog, FieldIcon, StatusBadge } from "../../components/ui";
import { FIELDS, fieldLabel } from "../../lib/constants.js";

export function RecordDetail({ row, onClose }) {
  return (
    <Dialog title={`CSV row ${row.row}`} subtitle={row.values.name || "Name missing"} onClose={onClose} wide>
      <div className="detail-body">
        <StatusBadge clean={row.issues.length === 0} />
        <dl className="detail-values">
          {Object.entries(FIELDS).map(([key, label]) => {
            const bad = row.issues.some((i) => i.field === key);
            return (
              <div key={key} className={bad ? "is-bad" : ""} data-field={key}>
                <dt><FieldIcon field={key} size={13} />{label}</dt>
                <dd className={key === "aadhaar" ? "mono" : ""}>{row.values[key] || <em>Missing</em>}</dd>
              </div>
            );
          })}
        </dl>
        {row.issues.length > 0 && (
          <section className="reasons">
            <h3>What to fix <span>{row.issues.length}</span></h3>
            <ul>{row.issues.map((issue) => (
              <li key={issue.field + issue.reason}><CircleAlert size={16} />
                <div><strong>{fieldLabel(issue.field)}</strong><p>{issue.reason}</p></div></li>
            ))}</ul>
          </section>
        )}
      </div>
      <div className="dialog-actions"><Button onClick={onClose}>Close</Button></div>
    </Dialog>
  );
}
