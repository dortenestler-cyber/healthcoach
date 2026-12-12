"use client";

// Zeigt an, ob gerade ein Toast („Rückgängig“) läuft. Das Coach-Banner wartet dann.
import { useEffect, useState } from "react";

let aktiv = 0;
const EVT = "hc-toast-status";
const emit = () => typeof window !== "undefined" && window.dispatchEvent(new Event(EVT));

export function toastMeldet(): () => void {
  aktiv += 1;
  emit();
  return () => {
    aktiv = Math.max(0, aktiv - 1);
    emit();
  };
}

export function useToastAktiv(): boolean {
  const [v, setV] = useState(aktiv > 0);
  useEffect(() => {
    const f = () => setV(aktiv > 0);
    window.addEventListener(EVT, f);
    f();
    return () => window.removeEventListener(EVT, f);
  }, []);
  return v;
}
