import React from "react";
import { CircleAlert, Info, X } from "lucide-react";
import { IconButton } from "./Button.jsx";

/** Inline message banner. `tone`: info | warn | error. */
export function Notice({ tone = "info", title, children, action, onDismiss, ...rest }) {
  const Icon = tone === "info" ? Info : CircleAlert;
  return (
    <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : "status"} {...rest}>
      <Icon size={19} aria-hidden="true" />
      <div className="notice-body">{title && <strong>{title}</strong>} {children}</div>
      {action}
      {onDismiss && <IconButton label="Dismiss" onClick={onDismiss}><X size={16} /></IconButton>}
    </div>
  );
}
