import React from "react";
import { ArrowDownToLine, ShieldCheck } from "lucide-react";
import { Button } from "../../components/ui";
import { useCountUp } from "../../hooks/useCountUp.js";
import { formatNumber, plural } from "../../lib/format.js";

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function Stat({ label, value, tone }) {
  const shown = useCountUp(value);
  return <div className={"stat " + (tone ?? "")}><b>{formatNumber(shown)}</b><span>{label}</span></div>;
}

export function VerdictHero({ summary, exportNote, onExport }) {
  const rate = summary.pass_rate ?? 0;
  const allClean = summary.total > 0 && summary.review === 0;
  const pct = useCountUp(Math.round(rate));
  const headline = summary.total === 0 ? "This file has no data rows"
    : allClean ? `All ${formatNumber(summary.total)} records are ready to import`
    : `${formatNumber(summary.review)} of ${formatNumber(summary.total)} records need review`;
  const detail = summary.total === 0 ? "Both exports will contain headers only."
    : allClean ? "No validation issues were found."
    : `${formatNumber(summary.issues)} ${plural(summary.issues, "issue")} found. Download the error report to fix them at the source.`;

  return (
    <section className={"verdict " + (allClean ? "is-ok" : "is-warn")} aria-label="Health summary">
      <div className="verdict-ring" role="img" aria-label={`Pass rate ${rate} percent`}>
        <svg viewBox="0 0 128 128" width="150" height="150">
          <defs>
            <linearGradient id="ringGood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#34d399" /><stop offset="1" stopColor="#22d3ee" /></linearGradient>
            <linearGradient id="ringWarn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbbf24" /><stop offset="1" stopColor="#fb7185" /></linearGradient>
          </defs>
          <circle cx="64" cy="64" r={RADIUS} className="ring-track" />
          <circle cx="64" cy="64" r={RADIUS} className="ring-value" stroke={`url(#${allClean ? "ringGood" : "ringWarn"})`}
            strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE * (1 - rate / 100)} transform="rotate(-90 64 64)" />
        </svg>
        <div><strong>{summary.pass_rate === null ? "—" : pct + "%"}</strong><span>pass rate</span></div>
      </div>

      <div className="verdict-main">
        <h2>{headline}</h2>
        <p>{detail}</p>
        <div className="stats">
          <Stat label="Checked" value={summary.total} />
          <Stat label="Clean" value={summary.clean} tone="good" />
          <Stat label="Need review" value={summary.review} tone="warn" />
          <Stat label="Issues" value={summary.issues} />
        </div>
      </div>

      <div className="verdict-export">
        <span className="eyebrow">Export</span>
        <Button variant="success" size="lg" onClick={() => onExport("clean")}>
          <ArrowDownToLine size={17} /> Clean Records CSV <b>{formatNumber(summary.clean)}</b>
        </Button>
        <Button variant="glass" size="lg" onClick={() => onExport("errors")}>
          <ArrowDownToLine size={17} /> Error Report CSV <b>{formatNumber(summary.review)}</b>
        </Button>
        <p role="status" className="export-note">{exportNote || <><ShieldCheck size={14} /> Aadhaar is masked in both files</>}</p>
      </div>
    </section>
  );
}
