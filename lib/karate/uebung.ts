"use client";

// Daten der Karate-Grundschule: Stufe je Technik (karate_progress, Kennung gs.…), geübte Wiederholungen je Tag (karate_uebung),
// Notizen in settings.data.karate.notizen. „Zuletzt dran“ folgt aus karate_uebung.
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { loadSettings, saveSettings } from "@/lib/training";
import { NEXT, type Status } from "@/lib/karate/programm";
import type { KarateMerk } from "@/lib/karate/ueben";

type Merk = KarateMerk & { notizen?: Record<string, string> };
type Row = { item_key: string; day: string; reps: number };

export function useGrundschule() {
  const [stufen, setStufen] = useState<Map<string, Status>>(new Map());
  const [rows, setRows] = useState<Row[]>([]);
  const [ziel, setZiel] = useState(5);
  const [notizen, setNotizen] = useState<Record<string, string>>({});
  const [verletzt, setVerletzt] = useState(false);
  const [fertig, setFertig] = useState(false);
  const [fehler, setFehler] = useState("");
  const heute = isoDay();

  const laden = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [s, pr, ue, inj] = await Promise.all([
      loadSettings(sb),
      sb.from("karate_progress").select("item_key, status").like("item_key", "gs.%"),
      sb.from("karate_uebung").select("item_key, day, reps").order("day", { ascending: false }).limit(1000),
      sb.from("injuries").select("id").is("ended_on", null),
    ]);
    if (pr.error) return setFehler("Die Grundschule konnte nicht geladen werden: " + pr.error.message);
    // Tabelle karate_uebung fehlt, solange die Migration nicht ausgeführt ist: Ansehen und Stufen gehen trotzdem
    setRows(ue.error ? [] : ((ue.data ?? []) as Row[]));
    setStufen(new Map(((pr.data ?? []) as { item_key: string; status: Status }[]).map((r) => [r.item_key, r.status])));
    const m = (s.karate ?? {}) as Merk;
    setZiel(Math.max(m.ziel ?? 5, 1));
    setNotizen(m.notizen ?? {});
    setVerletzt((inj.data ?? []).length > 0);
    setFehler("");
    setFertig(true);
  }, []);
  useEffect(() => {
    laden();
  }, [laden]);

  const stufe = useCallback((key: string): Status => stufen.get(key) ?? "offen", [stufen]);
  const zuletzt = useMemo(() => {
    const z: Record<string, string> = {};
    for (const r of rows) if (!z[r.item_key] || r.day > z[r.item_key]) z[r.item_key] = r.day;
    return z;
  }, [rows]);
  const heuteReps = useCallback((key: string) => rows.find((r) => r.item_key === key && r.day === heute)?.reps ?? 0, [rows, heute]);

  const setzeStufe = async (key: string, s: Status) => {
    const sb = supabase();
    if (!sb) return;
    setStufen((m) => new Map(m).set(key, s));
    const { error } = await sb.from("karate_progress").upsert({ item_key: key, status: s, updated_at: new Date().toISOString() }, { onConflict: "user_id,item_key" });
    if (error) setFehler("Das wurde nicht gespeichert: " + error.message);
  };
  const naechsteStufe = (key: string) => setzeStufe(key, NEXT[stufe(key)]);

  // Wiederholungen von heute dazuzählen (0 = nur „heute geübt“)
  const ueben = async (key: string, dazu: number) => {
    const sb = supabase();
    if (!sb) return;
    const neu = heuteReps(key) + dazu;
    setRows((r) => [{ item_key: key, day: heute, reps: neu }, ...r.filter((x) => !(x.item_key === key && x.day === heute))]);
    const { error } = await sb.from("karate_uebung").upsert({ item_key: key, day: heute, reps: neu }, { onConflict: "user_id,item_key,day" });
    if (error) setFehler("Das wurde nicht gespeichert: " + error.message);
  };

  const speichereNotiz = async (key: string, text: string) => {
    const sb = supabase();
    if (!sb) return;
    const t = text.trim();
    setNotizen((n) => ({ ...n, [key]: t }));
    const s = await loadSettings(sb);
    const m = (s.karate ?? {}) as Merk;
    await saveSettings(sb, { ...s, karate: { ...m, notizen: { ...(m.notizen ?? {}), [key]: t } } });
  };

  return { fertig, fehler, ziel, verletzt, heute, stufe, zuletzt, heuteReps, notizen, setzeStufe, naechsteStufe, ueben, speichereNotiz };
}

export function vorTagen(tag: string | undefined, heute: string): string {
  if (!tag) return "noch nie geübt";
  const n = Math.round((Date.parse(heute) - Date.parse(tag)) / 86400000);
  return n <= 0 ? "heute geübt" : n === 1 ? "zuletzt gestern" : `zuletzt vor ${n} Tagen`;
}
