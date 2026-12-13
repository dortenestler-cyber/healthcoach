"use client";

// Coach-Hinweise (Konzept 1.12.): Die Funktion push speichert jeden Hinweis in coach_hinweise.
// Heute zeigt die offenen als Karte, Gesundheit die zu Gesundheitsthemen mit der Ursache.
// Offen = nicht erledigt und noch gültig. Gelesen = Karte war zu sehen oder die Mitteilung wurde getippt.

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { REFRESH_EVENT } from "@/lib/refresh";

export type HinweisUrsache = {
  wert?: string;
  ueblich?: string;
  kurve?: { label: string; werte: number[] };
  empfehlung?: string;
  warnung?: string;
  link?: { href: string; label: string };
  muster?: string; // Zusammenhang hinter einem Ursachen-Hinweis, z. B. alkohol:hrv
};

export type CoachHinweis = {
  id: string;
  art: string;
  bereich: "heute" | "gesundheit";
  wichtigkeit: number;
  titel: string;
  text: string;
  ursache: HinweisUrsache | null;
  erstellt_am: string;
  gueltig_bis: string;
  gelesen_am: string | null;
  erledigt_am: string | null;
};

export const HINWEIS_EVENT = "hc-hinweise-neu";
const COLS = "id, art, bereich, wichtigkeit, titel, text, ursache, erstellt_am, gueltig_bis, gelesen_am, erledigt_am";

export const sortHinweise = (a: CoachHinweis, b: CoachHinweis) => a.wichtigkeit - b.wichtigkeit || b.erstellt_am.localeCompare(a.erstellt_am);

// Offene Hinweise; fehlt die Tabelle noch (Migration), bleibt die Liste leer
export async function loadOpenHinweise(): Promise<CoachHinweis[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data, error } = await sb.from("coach_hinweise").select(COLS).is("erledigt_am", null).gt("gueltig_bis", new Date().toISOString()).order("erstellt_am", { ascending: false }).limit(20);
  if (error) return [];
  return ((data ?? []) as CoachHinweis[]).sort(sortHinweise);
}

const changed = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(HINWEIS_EVENT));
};

export async function markRead(ids: string[]): Promise<void> {
  const sb = supabase();
  if (!sb || !ids.length) return;
  await sb.from("coach_hinweise").update({ gelesen_am: new Date().toISOString() }).in("id", ids).is("gelesen_am", null);
  changed();
}

export async function markDone(id: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const now = new Date().toISOString();
  await sb.from("coach_hinweise").update({ erledigt_am: now, gelesen_am: now }).eq("id", id);
  changed();
}

// Rückmeldung zum Hinweis (Ok, Stimmt nicht, Später); fehlt die Spalte noch (Migration), bleibt es ohne Wirkung
export async function setReaktion(id: string, reaktion: "ok" | "stimmt_nicht" | "spaeter"): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  await sb.from("coach_hinweise").update({ reaktion }).eq("id", id);
}

// Nummer aus der Adresse (?hinweis=…), wenn die Mitteilung getippt wurde
export function hinweisFromUrl(): string {
  try {
    return new URLSearchParams(window.location.search).get("hinweis") ?? "";
  } catch {
    return "";
  }
}

export function useOpenHinweise(): { list: CoachHinweis[]; reload: () => void } {
  const [list, setList] = useState<CoachHinweis[]>([]);
  const reload = useCallback(() => {
    loadOpenHinweise()
      .then(setList)
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    reload();
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(HINWEIS_EVENT, reload);
    window.addEventListener(REFRESH_EVENT, reload);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(HINWEIS_EVENT, reload);
      window.removeEventListener(REFRESH_EVENT, reload);
    };
  }, [reload]);
  return { list, reload };
}
