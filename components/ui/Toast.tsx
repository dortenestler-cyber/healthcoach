"use client";

import { createPortal } from "react-dom";

/** Banner unten, über der Tab-Leiste. Liegt direkt im body, damit Glas-Karten ihn nicht verschieben. */
export default function Toast({ text, onUndo }: { text: string; onUndo: () => void }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="toast" role="status">
      <span className="toast-text"><span className="toast-dot" aria-hidden="true" />{text}</span>
      <button type="button" className="toast-action" onClick={onUndo}>Rückgängig</button>
    </div>,
    document.body,
  );
}
