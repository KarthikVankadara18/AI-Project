import React from "react";
import { ArrowRight } from "lucide-react";
import { Button, Notice } from "../../components/ui";
import { fieldLabel } from "../../lib/constants.js";

export function SchemaNotice({ schema, onMap }) {
  if (!schema.missing.length && !schema.unused.length) return null;
  const ambiguous = new Set(schema.ambiguous);
  const missing = schema.missing.filter((k) => !ambiguous.has(k));
  const unused = schema.unused.map((i) => schema.headers[i]);
  const parts = [];
  if (missing.length) parts.push("Unmapped required fields: " + missing.map(fieldLabel).join(", ") + ".");
  if (ambiguous.size) parts.push("Multiple columns match " + [...ambiguous].map(fieldLabel).join(", ") + ".");
  if (unused.length) parts.push(`Ignored columns (${unused.length}): ${unused.slice(0, 5).join(", ")}${unused.length > 5 ? ", …" : ""}.`);
  return (
    <Notice tone={schema.missing.length ? "warn" : "info"} title={schema.missing.length ? "Check column mapping." : "Additional columns found."}
      action={onMap && <Button size="sm" onClick={onMap}>Map columns <ArrowRight size={14} /></Button>}>
      {parts.join(" ")}
    </Notice>
  );
}
