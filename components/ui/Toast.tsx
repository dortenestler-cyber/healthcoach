"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { toastMeldet } from "@/lib/toastStatus";

/** Banner unten, über der Tab-Leiste. Liegt direkt im body, damit Glas-Karten ihn nicht verschieben. */
export default function Toast({ text, onUndo }: { text: string; onUndo: () => void }) {
  useEffect(() => toastMeldet(), []);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="toast" role="status">
      <span className="toast-text"><span className="toast-dot" aria-hidden="true" />{text}</span>
      <button type="button" className="toast-action" onClick={onUndo}>Rückgängig</button>
    </div>,
    document.body,
  );
}
