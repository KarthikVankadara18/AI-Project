import React from "react";
import { Columns3, FileSpreadsheet, X } from "lucide-react";
import { Button, IconButton } from "../../components/ui";
import { FIELD_COUNT } from "../../lib/constants.js";

export function SourceStrip({ source, report, busy, onMap, onClear }) {
  return (
    <section className="source-strip" aria-label="Current CSV">
      <div className="source-name"><span className="source-icon"><FileSpreadsheet size={18} /></span><strong title={source.name}>{source.name}</strong></div>
      <div className="source-meta">
        <span>{FIELD_COUNT - report.schema.missing.length} of {FIELD_COUNT} fields mapped</span><i />
        <span>{report.schema.delimiter}-delimited</span>
        {source.kind === "saved" && <><i /><span>From history</span></>}
        {source.kind === "upload" && report.saved === false && <><i /><span>Not saved to history</span></>}
      </div>
      <div className="source-actions">
        {source.kind !== "saved" && <Button variant="link" disabled={busy} onClick={onMap}><Columns3 size={15} /> Map columns</Button>}
        <IconButton label="Clear current file" disabled={busy} onClick={onClear}><X size={16} /></IconButton>
      </div>
    </section>
  );
}
