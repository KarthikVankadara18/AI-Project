import React from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

export function StatusBadge({ clean }) {
  return clean
    ? <span className="badge badge-good"><CircleCheck size={13} /> Clean</span>
    : <span className="badge badge-warn"><CircleAlert size={13} /> Needs review</span>;
}
