"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { loadSettings, saveSettings } from "@/lib/training";
import type { IconName } from "@/components/ui/Icon";

// Schnellaktionen im ＋-Halbmond (Paket D): höchstens fünf, von dir gewählt, gespeichert in settings.data.quickActions.
// Wasser trägt mit einem Tipp ein, alle anderen öffnen das passende Blatt im Tagebuch (?blatt=…).
export type AktionKey = "checkin" | "wasser" | "getraenke" | "gewicht" | "symptome" | "blutung" | "training" | "gewohnheiten";
export type Aktion = { key: AktionKey; label: string; icon: IconName; blatt?: string };

export const AKTIONEN: Aktion[] = [
  { key: "checkin", label: "Check-in", icon: "sun", blatt: "checkin" },
  { key: "wasser", label: "Glas Wasser", icon: "glas" },
  { key: "getraenke", label: "Getränke", icon: "tasse", blatt: "getraenke" },
  { key: "gewicht", label: "Gewicht", icon: "waage", blatt: "gewicht" },
  { key: "symptome", label: "Symptome", icon: "warnung", blatt: "symptome" },
  { key: "blutung", label: "Blutung", icon: "tropfen", blatt: "blutung" },
  { key: "training", label: "Training", icon: "kettlebell", blatt: "training" },
  { key: "gewohnheiten", label: "Gewohnheiten", icon: "ziel", blatt: "gewohnheiten" },
];
export const MAX_AKTIONEN = 5;
export const STANDARD_AKTIONEN: AktionKey[] = ["checkin", "wasser", "gewicht", "symptome", "training"];
const LOKAL = "hc-schnellaktionen";
const EVENT = "hc-schnellaktionen-geaendert";

const gueltig = (v: unknown): AktionKey[] | null =>
  Array.isArray(v) ? (v.filter((k) => AKTIONEN.some((a) => a.key === k)).slice(0, MAX_AKTIONEN) as AktionKey[]) : null;

function lokal(): AktionKey[] | null {
  try {
    return gueltig(JSON.parse(localStorage.getItem(LOKAL) ?? "null"));
  } catch {
    return null;
  }
}

export function useSchnellaktionen(): [AktionKey[], (k: AktionKey[]) => Promise<string | null>] {
  const [keys, setKeys] = useState<AktionKey[]>(STANDARD_AKTIONEN);
  useEffect(() => {
    const l = lokal();
    if (l) setKeys(l);
    const sb = supabase();
    if (sb) loadSettings(sb).then((s) => { const g = gueltig(s.quickActions); if (g) { setKeys(g); try { localStorage.setItem(LOKAL, JSON.stringify(g)); } catch { /* ohne Speicher weiter */ } } }).catch(() => undefined);
    const on = () => { const l2 = lokal(); if (l2) setKeys(l2); };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  const save = async (next: AktionKey[]) => {
    setKeys(next);
    try { localStorage.setItem(LOKAL, JSON.stringify(next)); } catch { /* ohne Speicher weiter */ }
    window.dispatchEvent(new Event(EVENT));
    const sb = supabase();
    if (!sb) return null;
    const s = await loadSettings(sb); // frisch laden, damit nichts Anderes überschrieben wird
    const { error } = await saveSettings(sb, { ...s, quickActions: next });
    return error ? error.message : null;
  };
  return [keys, save];
}
