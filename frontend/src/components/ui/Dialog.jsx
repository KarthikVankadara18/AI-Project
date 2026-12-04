import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { IconButton } from "./Button.jsx";

/** Accessible modal built on the native <dialog>: focus trap, Esc to close, focus restore. */
export function Dialog({ title, subtitle, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const previous = document.activeElement;
    el.showModal();
    return () => {
      if (el.open) el.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  const closeOnBackdrop = (event) => {
    if (event.target !== ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    if (outside) onClose();
  };
  return (
    <dialog ref={ref} className={wide ? "dialog wide" : "dialog"} aria-labelledby="dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={closeOnBackdrop}>
      <div className="dialog-header">
        <div><h2 id="dialog-title">{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <IconButton label="Close dialog" onClick={onClose}><X size={19} /></IconButton>
      </div>
      {children}
    </dialog>
  );
}
