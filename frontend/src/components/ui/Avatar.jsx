import React from "react";
import { hueFrom, initials } from "../../lib/format.js";

/** Deterministic gradient avatar. Purely decorative, the name is always shown beside it. */
export function Avatar({ name, size = 36 }) {
  const hue = hueFrom(name);
  return (
    <span className="avatar" aria-hidden="true" style={{
      width: size, height: size, fontSize: size * 0.38,
      background: `linear-gradient(135deg, hsl(${hue} 78% 58%), hsl(${(hue + 48) % 360} 80% 46%))`,
    }}>{initials(name)}</span>
  );
}
