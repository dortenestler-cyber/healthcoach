// Log ↔ Garmin-Aktivität verknüpfen (ausgelagert aus KraftView, damit auch das Bearbeiten-Blatt es nutzt)
import { supabase } from "@/lib/supabase";
import { shiftDay } from "@/lib/dates";
import { abgleich, garminKandidaten, type GarminAct, type Workout } from "@/lib/kraft";

// Garmin-Aktivitäten der Tage um ein Log laden und verknüpfen. Eine Einheit im Verlauf, nichts wird doppelt gezählt.
export async function garminAbgleichen(w: Workout): Promise<"auto" | "vorschlag" | "keine"> {
  const sb = supabase();
  if (!sb) return "keine";
  const von = shiftDay(w.day, -1);
  const bis = shiftDay(w.day, 1);
  const [a, v] = await Promise.all([
    sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, avg_hr, max_hr, sport_override").gte("start_local", von).lte("start_local", bis + "T23:59:59"),
    sb.from("workouts").select("id, garmin_activity_id").not("garmin_activity_id", "is", null),
  ]);
  if (a.error) return "keine";
  const vergeben = new Map(((v.data ?? []) as { id: string; garmin_activity_id: number }[]).map((r) => [r.garmin_activity_id, r.id]));
  const treffer = abgleich(garminKandidaten(w, ((a.data ?? []) as GarminAct[]), vergeben));
  if (!treffer) return "keine";
  await sb.from("workouts").update({ garmin_activity_id: treffer.activity_id, link_state: treffer.state }).eq("id", w.id);
  return treffer.state;
}
