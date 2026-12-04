// Erholung gegen den Plan: reicht die Zeit seit dem letzten Krafttraining für die Muskeln der geplanten Einheit?
// Nur Zeit, keine Prozente, nur wenn nötig. Schätzung aus dem Log (lib/muskeln.ts), keine Messung.
import type { SupabaseClient } from "@supabase/supabase-js";
import { daysAgo, isoDay } from "@/lib/dates";
import { KATALOG } from "@/lib/uebungenKatalog";
import { erholung, muskelName, muskelnVon, stundenText, wirksameSaetze, type EinheitM, type MuskelRef } from "@/lib/muskeln";
import { loadSettings } from "@/lib/training";

export const KATALOG_REFS: MuskelRef[] = KATALOG.map((k) => ({ name: k.name, geraet: k.geraet, muskeln: k.muskeln }));

// Beendete Krafteinheiten der letzten Tage mit ihren Arbeitssätzen
export async function ladeEinheiten(sb: SupabaseClient, tage = 7): Promise<EinheitM[]> {
  const { data: w } = await sb.from("workouts").select("id, ended_at").not("ended_at", "is", null).gte("day", isoDay(daysAgo(tage)));
  const ws = (w ?? []) as { id: string; ended_at: string }[];
  if (!ws.length) return [];
  const { data: s } = await sb.from("workout_sets").select("*").in("workout_id", ws.map((x) => x.id)).not("done_at", "is", null);
  const rows = ((s ?? []) as { workout_id: string; exercise: string; reps: number; rpe: number | null; set_type?: string | null }[]).filter((r) => r.set_type !== "warm");
  return ws.map((x) => ({ ende: x.ended_at, saetze: rows.filter((r) => r.workout_id === x.id) }));
}

export type PlanItem = { exercise?: string; sets?: number; reps?: number; kind?: string; block?: string; muskeln?: string[] };

// Wirksame Sätze je Muskel für die Einträge einer Vorlage (Aufwärmen, Dehnen und Karate zählen nicht)
export function planBelastung(items: PlanItem[], liste: MuskelRef[] = KATALOG_REFS): Record<string, number> {
  const kraft = items.filter((x) => x.exercise && x.kind !== "karate" && x.block !== "aufwaermen" && x.block !== "dehnen");
  const refs: MuskelRef[] = kraft.map((x, i) => ({ name: `p${i}`, geraet: "", muskeln: x.muskeln?.length ? x.muskeln : muskelnVon(x.exercise!, liste) }));
  const saetze = kraft.flatMap((x, i) => Array.from({ length: x.sets ?? 3 }, () => ({ exercise: `p${i}`, reps: x.reps ?? 10, rpe: null as number | null })));
  return wirksameSaetze(saetze, refs);
}

// Muskeln der Einheit, die noch nicht erholt sind, mit der längsten Wartezeit
export function planWarnung(plan: Record<string, number>, rest: Record<string, number>): { muskeln: string[]; stunden: number } | null {
  const offen = Object.keys(plan).filter((k) => plan[k] >= 1 && (rest[k] ?? 0) > 0.5).sort((a, b) => (rest[b] ?? 0) - (rest[a] ?? 0));
  if (!offen.length) return null;
  return { muskeln: offen, stunden: rest[offen[0]] };
}

export const warnText = (w: { muskeln: string[]; stunden: number }) => {
  const namen = w.muskeln.slice(0, 3).map(muskelName);
  return `${namen.length > 1 ? namen.slice(0, -1).join(", ") + " und " + namen[namen.length - 1] : namen[0]} ${stundenText(w.stunden)} erholt`;
};

// Hinweis für einen Tag: nur wenn eine Krafteinheit aus einer Vorlage geplant ist und Muskeln noch nicht erholt sind
export async function erholungsHinweis(sb: SupabaseClient, day: string): Promise<string | null> {
  try {
    const { data: p } = await sb.from("planned_sessions").select("id, sport, status").eq("day", day).eq("sport", "kettlebell").eq("status", "geplant");
    const ids = ((p ?? []) as { id: string }[]).map((x) => x.id);
    if (!ids.length) return null;
    const verknuepft = ((await loadSettings(sb)).planVorlagen ?? {}) as Record<string, string>;
    const vorlagen = ids.map((i) => verknuepft[i]).filter(Boolean);
    if (!vorlagen.length) return null;
    const { data: t } = await sb.from("workout_templates").select("items").in("id", vorlagen);
    const items = ((t ?? []) as { items?: PlanItem[] }[]).flatMap((x) => x.items ?? []);
    if (!items.length) return null;
    const einheiten = await ladeEinheiten(sb);
    if (!einheiten.length) return null;
    const w = planWarnung(planBelastung(items), erholung(einheiten, KATALOG_REFS, Date.now()));
    return w ? warnText(w) : null;
  } catch {
    return null;
  }
}
