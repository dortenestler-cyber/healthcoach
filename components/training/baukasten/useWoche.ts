"use client";

// Daten und Aktionen der Planwoche im Baukasten: gespeichert wird in planned_sessions (Kalender, Heute und iPhone lesen es dort).
// Die Verknüpfung Einheit ↔ Vorlage steht in settings.data.planVorlagen (Einheit-Nummer → Vorlagen-Nummer), keine Migration nötig.
import { useCallback, useEffect, useMemo, useState } from "react";
import { isoDay } from "@/lib/dates";
import { announceNewData } from "@/lib/refresh";
import { supabase } from "@/lib/supabase";
import { fromIso, loadSettings, saveSettings, type Session } from "@/lib/training";

export type Vorlage = { id: string; name: string; items: { kind?: string }[] };

export const montag = (d: Date) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
export const plus = (iso: string, n: number) => { const d = fromIso(iso); d.setDate(d.getDate() + n); return isoDay(d); };
export const kw = (iso: string) => {
  const d = fromIso(iso);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const j = new Date(d.getFullYear(), 0, 4, 12);
  return 1 + Math.round(((d.getTime() - j.getTime()) / 86400000 - 3 + ((j.getDay() + 6) % 7)) / 7);
};
export const kurz = (iso: string) => fromIso(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });

export function useWoche() {
  const [start, setStart] = useState(() => isoDay(montag(new Date())));
  const [sessions, setSessions] = useState<Session[]>([]);
  const [vorlagen, setVorlagen] = useState<Vorlage[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [meldung, setMeldung] = useState("");
  const tage = useMemo(() => Array.from({ length: 7 }, (_, i) => plus(start, i)), [start]);

  const laden = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [p, v, s] = await Promise.all([
      sb.from("planned_sessions").select("*").gte("day", start).lte("day", plus(start, 6)).neq("status", "ausgelassen").order("day"),
      sb.from("workout_templates").select("id, name, items").order("created_at", { ascending: false }).limit(40),
      loadSettings(sb),
    ]);
    setSessions((p.data ?? []) as Session[]);
    setVorlagen(((v.data ?? []) as Vorlage[]).map((x) => ({ ...x, items: Array.isArray(x.items) ? x.items : [] })));
    setLinks((s.planVorlagen ?? {}) as Record<string, string>);
  }, [start]);
  useEffect(() => { void laden(); }, [laden]);

  const verknuepfen = useCallback(async (neu: Record<string, string | null>) => {
    const sb = supabase();
    if (!sb) return;
    const s = await loadSettings(sb);
    const alt = { ...((s.planVorlagen ?? {}) as Record<string, string>) };
    for (const k in neu) { if (neu[k]) alt[k] = neu[k]!; else delete alt[k]; }
    await saveSettings(sb, { ...s, planVorlagen: alt });
    setLinks(alt);
  }, []);

  // Legt eine Einheit an (aus Vorlage oder nur mit Sportart) und gibt ihre Nummer zurück
  const legeAn = useCallback(async (day: string, v: Vorlage | null, sport: Session["sport"]): Promise<string | null> => {
    const sb = supabase();
    if (!sb) return null;
    const kraft = v ? !v.items.every((x) => x.kind === "karate") : sport === "kettlebell";
    const { data, error } = await sb.from("planned_sessions").insert({ day, sport: v ? (kraft ? "kettlebell" : "karate") : sport, time: null, source: "eigen", note: v?.name ?? null }).select("id").single();
    if (error) { setMeldung("Speichern fehlgeschlagen: " + error.message); return null; }
    const id = (data as { id: string }).id;
    if (v) await verknuepfen({ [id]: v.id });
    announceNewData();
    void laden();
    return id;
  }, [laden, verknuepfen]);

  const verschiebe = useCallback(async (s: Session, day: string, kopie: boolean) => {
    const sb = supabase();
    if (!sb || s.day === day) return;
    if (kopie) {
      const { data, error } = await sb.from("planned_sessions").insert({ day, sport: s.sport, time: null, source: "eigen", note: s.note }).select("id").single();
      if (error) return setMeldung("Speichern fehlgeschlagen: " + error.message);
      if (links[s.id]) await verknuepfen({ [(data as { id: string }).id]: links[s.id] });
    } else {
      const { error } = await sb.from("planned_sessions").update({ day }).eq("id", s.id);
      if (error) return setMeldung("Speichern fehlgeschlagen: " + error.message);
    }
    announceNewData();
    void laden();
  }, [laden, links, verknuepfen]);

  const entfernen = useCallback(async (s: Session) => {
    const sb = supabase();
    if (!sb) return;
    await sb.from("planned_sessions").delete().eq("id", s.id);
    if (links[s.id]) await verknuepfen({ [s.id]: null });
    announceNewData();
    void laden();
  }, [laden, links, verknuepfen]);

  // Letzte Woche übernehmen: gleiche Einheiten am gleichen Wochentag, nichts doppelt
  const wieLetzte = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data } = await sb.from("planned_sessions").select("*").gte("day", plus(start, -7)).lte("day", plus(start, -1)).neq("status", "ausgelassen");
    const alt = (data ?? []) as Session[];
    const neu = alt.filter((a) => !sessions.some((s) => s.day === plus(a.day, 7) && s.sport === a.sport && (s.note ?? "") === (a.note ?? "")));
    if (!neu.length) return setMeldung(alt.length ? "Die Woche ist schon wie letzte Woche." : "Letzte Woche war nichts geplant.");
    const { data: ins, error } = await sb.from("planned_sessions").insert(neu.map((a) => ({ day: plus(a.day, 7), sport: a.sport, time: null, source: "eigen", note: a.note, ...(a.sport_label ? { sport_label: a.sport_label } : {}) }))).select("id");
    if (error) return setMeldung("Speichern fehlgeschlagen: " + error.message);
    const neuLinks: Record<string, string | null> = {};
    ((ins ?? []) as { id: string }[]).forEach((r, i) => { const v = links[neu[i].id]; if (v) neuLinks[r.id] = v; });
    if (Object.keys(neuLinks).length) await verknuepfen(neuLinks);
    setMeldung(`${neu.length} ${neu.length === 1 ? "Einheit" : "Einheiten"} übernommen.`);
    announceNewData();
    void laden();
  }, [laden, links, sessions, start, verknuepfen]);

  return { start, setStart, tage, sessions, vorlagen, links, meldung, setMeldung, laden, verknuepfen, legeAn, verschiebe, entfernen, wieLetzte };
}

export type Woche = ReturnType<typeof useWoche>;
