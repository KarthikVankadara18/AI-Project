import React from "react";
import { Layers3, LockKeyhole } from "lucide-react";

export function AppFooter() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span><Layers3 size={15} /> Rostercheck</span>
        <span><LockKeyhole size={13} /> Deterministic rules only. No AI model sees your data.</span>
      </div>
    </footer>
  );
}
