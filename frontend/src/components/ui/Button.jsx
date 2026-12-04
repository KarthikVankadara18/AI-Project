import React from "react";
import { LoaderCircle } from "lucide-react";

/**
 * @param {{variant?:"primary"|"secondary"|"glass"|"success"|"link", size?:"sm"|"md"|"lg", loading?:boolean}} props
 */
export function Button({ variant = "secondary", size = "md", loading = false, disabled, className = "", children, ...rest }) {
  return (
    <button type="button" className={`btn btn-${variant} btn-${size} ${className}`} disabled={disabled || loading} {...rest}>
      {loading && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function IconButton({ label, className = "", children, ...rest }) {
  return <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...rest}>{children}</button>;
}
