import React from "react";
import { BookOpen, LayoutDashboard, ListChecks, ShieldCheck } from "lucide-react";
import { PAGES } from "../../lib/constants.js";

const NAV = [
  { page: PAGES.WORKSPACE, label: "Workspace", icon: LayoutDashboard },
  { page: PAGES.RULES, label: "Validation rules", icon: BookOpen },
];

export function AppHeader({ page, onNavigate }) {
  return (
    <header className="topbar">
      <div className="container top-inner">
        <button className="brand" aria-label="Rostercheck workspace" onClick={() => onNavigate(PAGES.WORKSPACE)}>
          <span className="brand-mark"><ListChecks size={22} strokeWidth={2.5} /></span>Rostercheck
        </button>
        <nav aria-label="Main navigation">
          {NAV.map(({ page: target, label, icon: Icon }) => (
            <button key={target} className={"nav-item" + (page === target ? " active" : "")}
              aria-current={page === target ? "page" : undefined} onClick={() => onNavigate(target)}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </nav>
        <span className="private-label"><ShieldCheck size={16} /> Aadhaar always masked</span>
      </div>
    </header>
  );
}
