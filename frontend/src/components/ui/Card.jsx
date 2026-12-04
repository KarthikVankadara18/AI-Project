import React from "react";

export function Card({ as: Tag = "section", className = "", children, ...rest }) {
  return <Tag className={`card ${className}`} {...rest}>{children}</Tag>;
}

export function CardHeader({ icon: Icon, title, id, aside, children }) {
  return (
    <header className="card-head">
      <div className="card-title">
        {Icon && <span className="card-title-icon"><Icon size={18} /></span>}
        <div><h2 id={id}>{title}</h2>{children}</div>
      </div>
      {aside}
    </header>
  );
}
