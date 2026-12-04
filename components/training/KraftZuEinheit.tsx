"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { gewichtText, volumen, type WSet, type Workout } from "@/lib/kraft";

// Auf der Garmin-Einheit: das verknüpfte Krafttraining-Log (Übungen und Sätze). Zählt nicht zusätzlich in die Belastung.
export default function KraftZuEinheit({ activityId }: { activityId: number }) {
  const [w, setW] = useState<Workout | null>(null);
  const [sets, setSets] = useState<WSet[]>([]);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    (async () => {
      const { data, error } = await sb.from("workouts").select("*").eq("garmin_activity_id", activityId).maybeSingle();
      if (error || !data) return;
      setW(data as Workout);
      const { data: s } = await sb.from("workout_sets").select("*").eq("workout_id", (data as Workout).id).not("done_at", "is", null).order("pos").order("set_no");
      setSets((s ?? []) as WSet[]);
    })();
  }, [activityId]);
  if (!w || !sets.length) return null;
  const namen = Array.from(new Set(sets.map((s) => s.exercise)));
  return (
    <section className="card">
      <div className="card-row">
        <h2>Krafttraining-Log</h2>
        <span className="meta">{Math.round(volumen(sets)).toLocaleString("de-DE")} kg Volumen{w.effort ? ` · Anstrengung ${w.effort}` : ""}</span>
      </div>
      {namen.map((n) => {
        const mine = sets.filter((s) => s.exercise === n);
        return (
          <div key={n} className="card-row list-line">
            <span className="row-strong">{n}</span>
            <span className="meta">{mine.length} × {mine[0].reps} · {gewichtText(Number(mine[0].weight_kg), mine[0].pair)}</span>
          </div>
        );
      })}
      {w.note && <p className="meta">{w.note}</p>}
    </section>
  );
}
