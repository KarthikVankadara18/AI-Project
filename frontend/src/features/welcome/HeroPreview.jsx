import React from "react";
import { Check, TriangleAlert } from "lucide-react";

const ROWS = [
  { name: "Ananya Rao", ok: true, note: "All checks passed" },
  { name: "Zoya Mir", ok: false, note: "Email: missing @" },
  { name: "Aarav Sethi", ok: false, note: "Phone: 9 digits" },
  { name: "Meera Iyer", ok: true, note: "Aadhaar XXXX-XXXX-3433" },
];

/** Decorative product preview for the hero. Hidden from assistive tech. */
export function HeroPreview() {
  return (
    <div className="hero-preview" aria-hidden="true">
      <div className="hp-card">
        <div className="hp-top"><span className="hp-dots"><i /><i /><i /></span><b>sample_messy.csv</b></div>
        <div className="hp-score"><div className="hp-ring"><span>56%</span></div><div><strong>8 need review</strong><small>10 of 18 ready to import</small></div></div>
        <ul>{ROWS.map((r, i) => (
          <li key={r.name} style={{ "--i": i }} className={r.ok ? "ok" : "bad"}>
            <span className="hp-icon">{r.ok ? <Check size={13} /> : <TriangleAlert size={13} />}</span>
            <div><b>{r.name}</b><small>{r.note}</small></div>
          </li>
        ))}</ul>
      </div>
      <span className="hp-float f1">Duplicate ID caught</span>
      <span className="hp-float f2">Aadhaar masked</span>
    </div>
  );
}
