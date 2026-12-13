"use client";

// Gedächtnis des Coachs (Konzept coach-gedaechtnis): Muster aus den eigenen Daten, Reaktionen, Versuche, Sätze von dir.
// Fehlt die Tabelle noch (Migration 20261218090000), bleibt alles leer und der Coach arbeitet wie bisher.

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { REFRESH_EVENT } from "@/lib/refresh";
import { addDays, alleMuster, musterGrundlage, musterText } from "@/lib/ursachen";
import type { Data } from "@/lib/insights";

export type GedaechtnisArt = "muster" | "reaktion" | "versuch" | "von_dir";
export type Eintrag = {
  id: string;
  art: GedaechtnisArt;
  schluessel: string;
  text: string;
  grundlage: string | null;
  status: "aktiv" | "ruhend" | "abgelehnt";
  ruhe_bis: string | null;
  seit: string;
  bestaetigt_am: string | null;
};

export const GEDAECHTNIS_EVENT = "hc-gedaechtnis";
export const RUHE_TAGE = 60;
export const COACH_ZEILEN = 12; // so viele Zeilen gehen höchstens an den Coach
const COLS = "id, art, schluessel, text, grundlage, status, ruhe_bis, seit, bestaetigt_am";
const changed = () => typeof window !== "undefined" && window.dispatchEvent(new Event(GEDAECHTNIS_EVENT));

export async function loadGedaechtnis(): Promise<Eintrag[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data, error } = await sb.from("coach_gedaechtnis").select(COLS).order("aktualisiert_am", { ascending: false }).limit(200);
  if (error) return [];
  return (data ?? []) as Eintrag[];
}

// Schlüssel, die gerade „Stimmt nicht“ sind (Muster und Reaktionen)
export function stummeSchluessel(list: Eintrag[], heute: string = isoDay()): Set<string> {
  return new Set(list.filter((e) => e.status === "abgelehnt" && (e.ruhe_bis ?? "") >= heute).map((e) => e.schluessel));
}

// Muster abgleichen: neue anlegen, bestehende aktualisieren, nicht mehr gültige auf „ruhend“. Höchstens einmal je Tag.
export async function musterAbgleichen(data: Data, labels: Record<string, string>, list: Eintrag[]): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const heute = isoDay();
  const stumm = stummeSchluessel(list, heute);
  const jetzt = alleMuster(data, labels).filter((m) => !stumm.has(m.schluessel));
  const bekannt = new Map(list.filter((e) => e.art === "muster").map((e) => [e.schluessel, e]));
  const nun = new Date().toISOString();
  const rows = jetzt.map((m) => {
    const alt = bekannt.get(m.schluessel);
    return { art: "muster", schluessel: m.schluessel, text: musterText(m), grundlage: musterGrundlage(m), status: "aktiv", ruhe_bis: null, seit: alt?.seit ?? heute, aktualisiert_am: nun };
  });
  if (rows.length) await sb.from("coach_gedaechtnis").upsert(rows, { onConflict: "user_id,art,schluessel" });
  const weg = [...bekannt.values()].filter((e) => e.status === "aktiv" && !jetzt.some((m) => m.schluessel === e.schluessel)).map((e) => e.id);
  if (weg.length) await sb.from("coach_gedaechtnis").update({ status: "ruhend", aktualisiert_am: nun }).in("id", weg);
  changed();
}

export async function bestaetige(id: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  await sb.from("coach_gedaechtnis").update({ bestaetigt_am: new Date().toISOString(), status: "aktiv", ruhe_bis: null }).eq("id", id);
  changed();
}

export async function stimmtNicht(id: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  await sb.from("coach_gedaechtnis").update({ status: "abgelehnt", ruhe_bis: addDays(isoDay(), RUHE_TAGE), aktualisiert_am: new Date().toISOString() }).eq("id", id);
  changed();
}

export async function vergessen(id: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  await sb.from("coach_gedaechtnis").delete().eq("id", id);
  changed();
}

// Aus dem Banner: „Stimmt nicht“ zu einem Zusammenhang (Schlüssel wie alkohol:hrv)
export async function musterAblehnen(schluessel: string, text: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  await sb.from("coach_gedaechtnis").upsert(
    { art: "reaktion", schluessel, text: `„${text}“ hast du als „Stimmt nicht“ markiert.`, status: "abgelehnt", ruhe_bis: addDays(isoDay(), RUHE_TAGE), aktualisiert_am: new Date().toISOString() },
    { onConflict: "user_id,art,schluessel" },
  );
  changed();
}

// „Merk dir: …“ im Chat
export async function merkDir(text: string): Promise<boolean> {
  const sb = supabase();
  if (!sb) return false;
  const { error } = await sb.from("coach_gedaechtnis").insert({ art: "von_dir", schluessel: String(Date.now()), text: text.trim().slice(0, 300), status: "aktiv", bestaetigt_am: new Date().toISOString() });
  if (!error) changed();
  return !error;
}

export function useGedaechtnis(): { list: Eintrag[]; reload: () => void; geladen: boolean } {
  const [list, setList] = useState<Eintrag[]>([]);
  const [geladen, setGeladen] = useState(false);
  const reload = useCallback(() => {
    loadGedaechtnis().then((l) => { setList(l); setGeladen(true); }).catch(() => setGeladen(true));
  }, []);
  useEffect(() => {
    reload();
    window.addEventListener(GEDAECHTNIS_EVENT, reload);
    window.addEventListener(REFRESH_EVENT, reload);
    return () => {
      window.removeEventListener(GEDAECHTNIS_EVENT, reload);
      window.removeEventListener(REFRESH_EVENT, reload);
    };
  }, [reload]);
  return { list, reload, geladen };
}

// Zeilen für den Coach: aktive Muster, Sätze von dir, Versuche, abgelehnte Zusammenhänge (höchstens COACH_ZEILEN)
export function coachZeilen(list: Eintrag[], heute: string = isoDay()): string[] {
  const out: string[] = [];
  for (const e of list) {
    if (e.status === "ruhend") continue;
    if (e.status === "abgelehnt") {
      if ((e.ruhe_bis ?? "") >= heute) out.push(`Von ihr als „stimmt nicht“ markiert (bis ${e.ruhe_bis}): ${e.text}`);
      continue;
    }
    const art = e.art === "muster" ? "Muster" : e.art === "von_dir" ? "Von ihr" : e.art === "versuch" ? "Versuch" : "Reaktion";
    out.push(`${art}: ${e.text}${e.grundlage ? ` (${e.grundlage})` : ""}`);
  }
  return out.slice(0, COACH_ZEILEN);
}
