"use client";

import { useEffect, useState } from "react";

// Wetter für den Kopf von Heute. Open-Meteo, kostenlos und ohne Schlüssel.
// Ort: Gerätestandort (auf ca. 1 km gerundet, nur im Browser gemerkt, nie in Supabase). Abgelehnt oder nicht verfügbar: Nürnberg.
// Es gehen nur gerundete Koordinaten raus (Open-Meteo fürs Wetter, BigDataCloud für den Ortsnamen), nichts aus dem Tagebuch.
export const WETTER_ORT = { name: "Nürnberg", lat: 49.45, lon: 11.08 };

export type WetterArt = "klar" | "wolkig" | "bedeckt" | "nebel" | "regen" | "schnee" | "gewitter";
export type Wetter = { art: WetterArt; nacht: boolean; temp: number; at: number; ort: string };

const KEY = "hc-wetter-v2";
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

const runde = (n: number) => Math.round(n * 100) / 100;

function position(): Promise<{ lat: number; lon: number; geraet: boolean }> {
  const rueckfall = { lat: WETTER_ORT.lat, lon: WETTER_ORT.lon, geraet: false };
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(rueckfall);
  return new Promise((ok) => {
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: runde(p.coords.latitude), lon: runde(p.coords.longitude), geraet: true }),
      () => ok(rueckfall),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: FRISCH },
    );
  });
}

async function ortsname(lat: number, lon: number, signal: AbortSignal): Promise<string> {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=de`, { signal });
    const j = await r.json();
    return (j?.city || j?.locality || "").trim();
  } catch {
    return "";
  }
}

export function useWetter(aktiv = true): Wetter | null {
  const [w, setW] = useState<Wetter | null>(zwischen); // nach dem ersten Laden sofort da, beim Seitenwechsel kein Flackern
  useEffect(() => {
    if (!aktiv) return;
    const alt = lies();
    if (alt) setW(alt);
    if (alt && Date.now() - alt.at < FRISCH) return;
    const ctl = new AbortController();
    (async () => {
      const pos = await position();
      if (ctl.signal.aborted) return;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${pos.lat}&longitude=${pos.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`;
      const [r, ort] = await Promise.all([fetch(url, { signal: ctl.signal }), pos.geraet ? ortsname(pos.lat, pos.lon, ctl.signal) : Promise.resolve(WETTER_ORT.name)]);
      if (!r.ok) return;
      const c = (await r.json())?.current;
      if (!c || typeof c.temperature_2m !== "number") return;
      const neu: Wetter = { art: artAusCode(Number(c.weather_code)), nacht: c.is_day === 0, temp: Math.round(c.temperature_2m), at: Date.now(), ort: ort || (alt?.ort ?? WETTER_ORT.name) };
      zwischen = neu;
      try { localStorage.setItem(KEY, JSON.stringify(neu)); } catch {}
      setW(neu);
    })().catch(() => {}); // ohne Wetter bleibt der bisherige Kopf
    return () => ctl.abort();
  }, [aktiv]);
  return w;
}
