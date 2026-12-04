import React, { useState } from "react";
import { Check } from "lucide-react";
import { Button, Dialog, FieldIcon, Notice } from "../../components/ui";
import { FIELDS } from "../../lib/constants.js";

export function ColumnMapper({ schema, busy, onClose, onApply }) {
  const [draft, setDraft] = useState(schema.mapping);
  const [error, setError] = useState("");
  const chosen = Object.values(draft).filter((v) => v !== null);
  const duplicates = new Set(chosen).size !== chosen.length;

  async function submit(event) {
    event.preventDefault();
    if (duplicates) return;
    setError("");
    try { await onApply(draft); } catch (err) { setError(err.message); }
  }

  return (
    <Dialog title="Map columns" subtitle="Match each required field to one column in your CSV." onClose={busy ? () => {} : onClose}>
      <form onSubmit={submit}>
        <div className="mapping-list">
          {Object.entries(FIELDS).map(([key, label]) => (
            <label key={key}>
              <span><FieldIcon field={key} tile size={15} />{label}</span>
              <select disabled={busy} value={draft[key] ?? ""}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value === "" ? null : Number(e.target.value) })}>
                <option value="">Unmapped</option>
                {schema.headers.map((header, i) => <option key={i} value={i}>{i + 1}. {header}</option>)}
              </select>
            </label>
          ))}
        </div>
        {(duplicates || error) && <div className="dialog-notice"><Notice tone="warn">{duplicates ? "Each source column can be used only once." : error}</Notice></div>}
        <div className="dialog-actions">
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy} disabled={duplicates}><Check size={16} /> Apply mapping</Button>
        </div>
      </form>
    </Dialog>
  );
}
