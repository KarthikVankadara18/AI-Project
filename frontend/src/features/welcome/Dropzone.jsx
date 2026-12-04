import React, { useState } from "react";
import { ArrowRight, Upload } from "lucide-react";
import { Button } from "../../components/ui";

export function Dropzone({ busy, onChoose, onFile }) {
  const [dragging, setDragging] = useState(false);
  return (
    <div className={"dropzone" + (dragging ? " dragging" : "")}
      onDragOver={(e) => { e.preventDefault(); if (!busy) setDragging(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); if (!busy && e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); }}>
      <span className="upload-symbol"><Upload size={30} strokeWidth={1.7} /></span>
      <strong>{dragging ? "Drop to validate" : "Drag your CSV here"}</strong>
      <span className="dz-or">or</span>
      <Button variant="primary" size="lg" disabled={busy} onClick={onChoose}>Choose file <ArrowRight size={16} /></Button>
      <small>CSV or TSV · up to 2 MiB · any column order</small>
    </div>
  );
}
