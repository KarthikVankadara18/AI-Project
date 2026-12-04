import React, { useState } from "react";
import { BarChart3, ChevronDown, ChevronUp } from "lucide-react";
import { Button, Card, CardHeader } from "../../components/ui";
import { formatNumber } from "../../lib/format.js";

const COLLAPSED_COUNT = 6;

export function DepartmentChart({ items }) {
  const [expanded, setExpanded] = useState(false);
  const max = items.reduce((n, d) => Math.max(n, d.clean + d.review), 1);
  const visible = expanded ? items : items.slice(0, COLLAPSED_COUNT);
  return (
    <Card className="chart-card">
      <CardHeader icon={BarChart3} title="Department breakdown"
        aside={<div className="legend"><span><i className="lg-clean" />Clean</span><span><i className="lg-review" />Need review</span></div>} />
      {items.length ? (
        <div className="bars">
          {visible.map((d, i) => (
            <div key={d.name} className="bar-row" style={{ "--i": i }} aria-label={`${d.name}: ${d.clean} clean, ${d.review} need review`}>
              <span className="bar-name" title={d.name}>{d.name}</span>
              <div className="bar-track" title={`${d.clean} clean · ${d.review} need review`}>
                <span className="bar-clean" style={{ width: (d.clean * 100) / max + "%" }} />
                <span className="bar-review" style={{ width: (d.review * 100) / max + "%" }} />
              </div>
              <b>{formatNumber(d.clean + d.review)}</b>
            </div>
          ))}
        </div>
      ) : <p className="empty-state">No departments to display.</p>}
      {items.length > COLLAPSED_COUNT && (
        <Button variant="link" className="more" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show fewer" : `Show all ${items.length} departments`} {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </Button>
      )}
    </Card>
  );
}
