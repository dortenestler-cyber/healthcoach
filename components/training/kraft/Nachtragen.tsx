"use client";

import { useCallback, useEffect, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay, longDate } from "@/lib/dates";
import { durationText } from "@/lib/garmin";
import { istKraft, type GarminAct, type Workout } from "@/lib/kraft";

// Einheit nachtragen: aus einer Garmin-Aktivität ohne Log (Zeiten übernommen) oder leer mit Tag und Zeiten.
// Danach öffnet das Bearbeiten-Blatt, dort kommen die Übungen dazu.
export default function Nachtragen({ open, onClose, onAngelegt }: { open: boolean; onClose: () => void; onAngelegt: (w: Workout) => void }) {
  const sb = supabase();
  const [offen, setOffen] = useState<GarminAct[]>([]);
  const [tag, setTag] = useState(isoDay());
  const [fehler, setFehler] = useState("");

  const laden = useCallback(async () => {
    if (!sb) return;
    const [a, v] = await Promise.all([
      sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, avg_hr, max_hr, sport_override").gte("start_local", isoDay(daysAgo(14))).order("start_local", { ascending: false }),
      sb.from("workouts").select("garmin_activity_id").not("garmin_activity_id", "is", null),
    ]);
    const vergeben = new Set(((v.data ?? []) as { garmin_activity_id: number }[]).map((r) => r.garmin_activity_id));
    setOffen(((a.data ?? []) as GarminAct[]).filter((x) => istKraft(x) && !vergeben.has(x.activity_id)));
  }, [sb]);
  useEffect(() => { if (open) { setFehler(""); void laden(); } }, [open, laden]);

  const anlegen = async (row: { day: string; started_at: string; ended_at: string; garmin_activity_id?: number }) => {
    if (!sb) return;
    const { data, error } = await sb.from("workouts").insert({ name: "Krafttraining", ...row, ...(row.garmin_activity_id ? { link_state: "manuell" } : {}) }).select("*").single();
    if (error || !data) return setFehler("Einheit konnte nicht angelegt werden: " + (error?.message ?? ""));
    onClose();
    onAngelegt(data as Workout);
  };
  const ausGarmin = (a: GarminAct) => {
    const start = new Date((a.start_local ?? "").replace(" ", "T"));
    const ende = new Date(start.getTime() + Math.max(10, Math.round((a.duration_s ?? 3600) / 60)) * 60000);
    return anlegen({ day: isoDay(start), started_at: start.toISOString(), ended_at: ende.toISOString(), garmin_activity_id: a.activity_id });
  };
  const leer = () => {
    const start = new Date(`${tag}T18:00:00`);
    return anlegen({ day: tag, started_at: start.toISOString(), ended_at: new Date(start.getTime() + 3600000).toISOString() });
  };

  return (
    <EditSheet title="Einheit nachtragen" open={open} onClose={onClose} instant error={fehler}>
      {offen.length > 0 && (
        <>
          <span className="eyebrow">Garmin-Aktivität ohne Log</span>
          {offen.map((a) => (
            <button key={a.activity_id} type="button" className="btn btn-quiet" onClick={() => ausGarmin(a)}>
              {a.name ?? "Krafttraining"} · {a.start_local ? longDate(new Date(a.start_local.slice(0, 10) + "T12:00:00")) : ""} {a.start_local?.slice(11, 16)} · {durationText(a.duration_s)}
            </button>
          ))}
        </>
      )}
      <span className="eyebrow">Leer anlegen</span>
      <label className="stack"><span className="eyebrow">Tag</span><input className="input" type="date" max={isoDay()} value={tag} onChange={(e) => setTag(e.target.value)} /></label>
      <button type="button" className="btn btn-dark" onClick={leer} disabled={!tag}>Anlegen</button>
    </EditSheet>
  );
}
