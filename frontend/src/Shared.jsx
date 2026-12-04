import React, { useEffect, useRef } from "react";
import { Fingerprint, Hash, IdCard, Mail, Phone, CalendarDays, Building2, UserRound, X } from "lucide-react";

export const fieldIcons = {
  employee_id: Hash, name: UserRound, email: Mail, phone: Phone,
  aadhaar: Fingerprint, date_of_joining: CalendarDays, department: Building2,
};

export function FieldIcon({ field, size = 17 }) {
  const Icon = fieldIcons[field] || IdCard;
  return <Icon size={size} strokeWidth={1.7} aria-hidden="true" />;
}

export function Dialog({ title, subtitle, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const previousFocus = document.activeElement;
    el.showModal();
    return () => {
      if (el.open) el.close();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={ref} className={wide ? "dialog wide" : "dialog"} aria-labelledby="dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === ref.current) {
        const box = ref.current.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose();
      } }}>
      <div className="dialog-header">
        <div><h2 id="dialog-title">{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <button className="icon-btn" aria-label="Close dialog" onClick={onClose}><X size={19} /></button>
      </div>
      {children}
    </dialog>
  );
}
