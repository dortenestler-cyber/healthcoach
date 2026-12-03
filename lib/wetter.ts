"use client";

import { useEffect, useState } from "react";

// Wetter für den Kopf von Heute. Open-Meteo, kostenlos und ohne Schlüssel.
// Es gehen nur Ortskoordinaten raus, nichts aus dem Tagebuch. Ort fest: Nürnberg.
export const WETTER_ORT = { name: "Nürnberg", lat: 49.45, lon: 11.08 };

export type WetterArt = "klar" | "wolkig" | "bedeckt" | "nebel" | "regen" | "schnee" | "gewitter";
export type Wetter = { art: WetterArt; nacht: boolean; temp: number; at: number };

const KEY = "hc-wetter-v1";
const FRISCH = 30 * 60000;
let zwischen: Wetter | null = null; // überlebt den Seitenwechsel, kein Flackern

export function artAusCode(code: number): WetterArt {
  if (code <= 1) return "klar";
  if (code === 2) return "wolkig";
  if (code === 3) return "bedeckt";
  if (code === 45 || code === 48) return "nebel";
  if (code >= 95) return "gewitter";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "schnee";
  return "regen"; // 51–67, 80–82
}

export const WETTER_TEXT: Record<WetterArt, string> = {
  klar: "Klar", wolkig: "Wolkig", bedeckt: "Bedeckt", nebel: "Nebel", regen: "Regen", schnee: "Schnee", gewitter: "Gewitter",
};

function lies(): Wetter | null {
  if (zwischen) return zwischen;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (zwischen = JSON.parse(raw) as Wetter);
  } catch {}
  return null;
}

export function useWetter(aktiv = true): Wetter | null {
  const [w, setW] = useState<Wetter | null>(null);
  useEffect(() => {
    if (!aktiv) return;
    const alt = lies();
    if (alt) setW(alt);
    if (alt && Date.now() - alt.at < FRISCH) return;
    const ctl = new AbortController();
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${WETTER_ORT.lat}&longitude=${WETTER_ORT.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    fetch(url, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => {
        const c = j?.current;
        if (!c || typeof c.temperature_2m !== "number") return;
        const neu: Wetter = { art: artAusCode(Number(c.weather_code)), nacht: c.is_day === 0, temp: Math.round(c.temperature_2m), at: Date.now() };
        zwischen = neu;
        try { localStorage.setItem(KEY, JSON.stringify(neu)); } catch {}
        setW(neu);
      })
      .catch(() => {}); // ohne Wetter bleibt der bisherige Kopf
    return () => ctl.abort();
  }, [aktiv]);
  return w;
}
