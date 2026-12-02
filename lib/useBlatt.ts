"use client";

import { useEffect, useRef } from "react";

// Öffnet ein Blatt im Tagebuch über einen Link (?blatt=name) oder, wenn man schon dort ist, über das Ereignis HC_BLATT.
// Der ＋-Halbmond nutzt das. Der Parameter wird nach dem Öffnen aus der Adresse entfernt.
export const HC_BLATT = "hc-blatt";

export function oeffneBlatt(name: string) {
  window.dispatchEvent(new CustomEvent(HC_BLATT, { detail: name }));
}

export function useBlatt(name: string, open: () => void) {
  const cb = useRef(open);
  cb.current = open;
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("blatt") === name) {
      url.searchParams.delete("blatt");
      window.history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
      cb.current();
    }
    const on = (e: Event) => { if ((e as CustomEvent<string>).detail === name) cb.current(); };
    window.addEventListener(HC_BLATT, on);
    return () => window.removeEventListener(HC_BLATT, on);
  }, [name]);
}
