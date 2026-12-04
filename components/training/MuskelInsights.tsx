"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { useRefresh } from "@/lib/refresh";
import { useBibliothek } from "@/lib/uebungen";
import { erholung, muskelName, stufe, stundenText, wirksameSaetze, zeilenAus, type EinheitM } from "@/lib/muskeln";
import MuskelKarte from "@/components/training/kraft/MuskelKarte";

// Training › Insights: Muskelbelastung der letzten 7 Tage und geschätzte Erholung je Muskelgruppe aus dem Krafttraining-Log.
export default function MuskelInsights() {
  const { liste } = useBibliothek();
  const [einheiten, setEinheiten] = useState<EinheitM[] | null>(null);
  const laden = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data: w } = await sb.from("workouts").select("id, ended_at").not("ended_at", "is", null).gte("day", isoDay(daysAgo(7)));
    const ws = (w ?? []) as { id: string; ended_at: string }[];
    if (!ws.length) return setEinheiten([]);
    const { data: s } = await sb.from("workout_sets").select("*").in("workout_id", ws.map((x) => x.id)).not("done_at", "is", null);
    const rows = ((s ?? []) as { workout_id: string; exercise: string; reps: number; rpe: number | null; set_type?: string | null }[]).filter((r) => r.set_type !== "warm");
    setEinheiten(ws.map((x) => ({ ende: x.ended_at, saetze: rows.filter((r) => r.workout_id === x.id) })));
  }, []);
  useRefresh(laden);
  useEffect(() => { laden(); }, [laden]);

  if (!einheiten || einheiten.length === 0) return null;
  const alle = wirksameSaetze(einheiten.flatMap((e) => e.saetze), liste);
  const stufen: Record<string, number> = {};
  for (const k in alle) stufen[k] = stufe(alle[k], 16);
  const rest = erholung(einheiten, liste, Date.now());
  const offen = Object.keys(rest).filter((k) => rest[k] > 0.5).sort((a, b) => rest[b] - rest[a]);
  const titel = offen.length ? `${muskelName(offen[0])} ${stundenText(rest[offen[0]])} erholt` : "Alle Muskelgruppen sind erholt";
  return (
    <MuskelKarte
      kopf="Muskelbelastung · 7 Tage"
      titel={titel}
      stufen={stufen}
      zeilen={zeilenAus(stufen, (k) => (rest[k] > 0.5 ? stundenText(rest[k]) : "bereit"))}
    />
  );
}
