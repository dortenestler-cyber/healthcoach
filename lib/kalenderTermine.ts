import type { SupabaseClient } from "@supabase/supabase-js";

// Eigene Termine im Kalender (Migration 20261219090000_kalender_termine). Ohne Migration bleibt die Liste leer.
export type Termin = { id: string; day: string; titel: string; time: string | null; note: string | null };

export async function ladeTermine(sb: SupabaseClient, von: string, bis: string): Promise<Termin[]> {
  const { data, error } = await sb.from("kalender_termine").select("id, day, titel, time, note").gte("day", von).lte("day", bis).order("day").order("time", { nullsFirst: true });
  if (error) return [];
  return ((data ?? []) as Termin[]).map((t) => ({ ...t, time: t.time ? t.time.slice(0, 5) : null }));
}

export const terminZeit = (t: Termin) => (t.time ? `${t.time} Uhr` : "ganztägig");
