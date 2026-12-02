"use client";

// Coach-Trainingsplan (Paket E): fünf Fragen, der Coach schlägt einen Plan über 4 bis 12 Wochen vor.
// Der Plan liegt in den Einstellungen (settings.data.trainingPlan), keine eigene Tabelle.
// Die App prüft die Antwort des Coachs (nur Sportarten aus dem Katalog, gültige Tage, Dauer, Wochenzahl)
// und speichert erst nach „Annehmen“. In den Kalender kommt er nur auf Tipp.
import type { SupabaseClient } from "@supabase/supabase-js";
import { isoDay } from "@/lib/dates";
import { KATALOG, sportByKey } from "@/lib/sportKatalog";
import { buildCoachContext } from "@/lib/coachContext";
import { fromIso, loadSettings, saveSettings, WEEKDAY_LABELS, type Sport } from "@/lib/training";

export const ZIELE = [
  { key: "kraft", label: "Kraft aufbauen" },
  { key: "ausdauer", label: "Ausdauer" },
  { key: "karate", label: "Karate-Prüfung" },
  { key: "bouldern", label: "Bouldern 6A" },
  { key: "beweglich", label: "Beweglichkeit" },
  { key: "fit", label: "Fit bleiben" },
];
export const DAUERN = [30, 45, 60, 90];
export const WOCHEN = [4, 8, 12];

export type PlanAntworten = { ziel: string; tage: number[]; dauer: number; favoriten: string[]; einschraenkung: string; wochen: number };
export type PlanEinheit = { tag: number; sport: string; min: number; warum: string; leicht?: boolean };
export type PlanWoche = { nr: number; fokus: string; einheiten: PlanEinheit[] };
export type TrainingPlan = { start: string; erstellt: string; antworten: PlanAntworten; wochen: PlanWoche[]; vorschlag: boolean; hinweis?: string };

export const sportLabel = (key: string) => sportByKey(key)?.label ?? key;
export const sportCore = (key: string): Sport => sportByKey(key)?.core ?? "sonstiges";

// Montag der nächsten Woche (oder heute, wenn Montag)
export function naechsterMontag(von = new Date()): string {
  const d = new Date(von.getFullYear(), von.getMonth(), von.getDate(), 12);
  const add = (8 - (d.getDay() === 0 ? 7 : d.getDay())) % 7;
  d.setDate(d.getDate() + add);
  return isoDay(d);
}

export const einheitTag = (start: string, woche: number, tag: number): string => {
  const d = fromIso(start);
  d.setDate(d.getDate() + (woche - 1) * 7 + (tag - 1));
  return isoDay(d);
};

// Antwort des Coachs prüfen. Wirft einen Fehlertext, wenn nichts Brauchbares dabei ist.
export function pruefePlan(roh: string, a: PlanAntworten): PlanWoche[] {
  let text = roh.trim();
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (m) text = m[1];
  const i = text.indexOf("{");
  const j = text.lastIndexOf("}");
  if (i < 0 || j < i) throw new Error("Der Coach hat keinen Plan geliefert. Bitte noch einmal versuchen.");
  let obj: { wochen?: unknown };
  try {
    obj = JSON.parse(text.slice(i, j + 1));
  } catch {
    throw new Error("Der Plan war unvollständig. Bitte noch einmal versuchen.");
  }
  if (!Array.isArray(obj.wochen)) throw new Error("Der Plan hatte keine Wochen. Bitte noch einmal versuchen.");
  const erlaubt = new Set(KATALOG.map((k) => k.key));
  const wochen: PlanWoche[] = [];
  for (const w of obj.wochen.slice(0, a.wochen) as { fokus?: unknown; einheiten?: unknown }[]) {
    const ein: PlanEinheit[] = [];
    const belegt = new Set<number>();
    for (const e of (Array.isArray(w.einheiten) ? w.einheiten : []) as Record<string, unknown>[]) {
      const tag = Number(e.tag);
      const sport = String(e.sport ?? "");
      const min = Math.round(Number(e.min));
      if (!Number.isInteger(tag) || tag < 1 || tag > 7 || belegt.has(tag) || !a.tage.includes(tag)) continue;
      if (!erlaubt.has(sport) || !Number.isFinite(min) || min < 10 || min > 180) continue;
      belegt.add(tag);
      ein.push({ tag, sport, min, warum: String(e.warum ?? "").slice(0, 200), leicht: e.leicht === true ? true : undefined });
    }
    ein.sort((x, y) => x.tag - y.tag);
    wochen.push({ nr: wochen.length + 1, fokus: String(w.fokus ?? "").slice(0, 80), einheiten: ein.slice(0, a.tage.length) });
  }
  if (wochen.length < Math.min(4, a.wochen) || wochen.some((w) => w.einheiten.length === 0)) throw new Error("Der Plan war unvollständig. Bitte noch einmal versuchen.");
  return wochen;
}

const frageText = (a: PlanAntworten, wunsch?: string, alt?: TrainingPlan) => {
  const ziel = ZIELE.find((z) => z.key === a.ziel)?.label ?? a.ziel;
  const kurz = alt ? "\nBisheriger Plan (Kurzform): " + alt.wochen.map((w) => `W${w.nr}: ${w.einheiten.map((e) => `${e.tag}${e.sport}${e.min}`).join(" ")}`).join("; ") : "";
  return [
    `Erstelle einen Trainingsplan über ${a.wochen} Wochen.`,
    `Ziel: ${ziel}. Mögliche Tage: ${a.tage.map((t) => WEEKDAY_LABELS[t - 1]).join(", ")} (Tag 1 = Montag). Dauer je Einheit: etwa ${a.dauer} Minuten.`,
    `Gern gemachte Sportarten (Schlüssel): ${a.favoriten.join(", ") || "keine Angabe"}.`,
    `Einschränkungen: ${a.einschraenkung.trim() || "keine genannt"}.`,
    wunsch ? `Änderungswunsch zum bisherigen Plan: ${wunsch.slice(0, 300)}${kurz}` : "",
  ].filter(Boolean).join("\n");
};

async function fehlerText(error: unknown, data: unknown): Promise<string | undefined> {
  let detail = (data as { error?: string } | null)?.error;
  if (error) {
    detail = (error as Error).message;
    try {
      const res = (error as { context?: Response }).context;
      if (res && typeof res.json === "function") detail = (await res.json())?.error ?? detail;
    } catch {
      // Standardtext behalten
    }
  }
  return detail;
}

export async function planErstellen(sb: SupabaseClient, a: PlanAntworten, wunsch?: string, alt?: TrainingPlan): Promise<TrainingPlan> {
  const ctx = await buildCoachContext().catch(() => "");
  const { data, error } = await sb.functions.invoke("coach", { body: { mode: "plan", message: frageText(a, wunsch, alt), context: ctx } });
  const detail = await fehlerText(error, data);
  const text = (data as { answer?: string } | null)?.answer?.trim();
  if (detail || !text) throw new Error(detail ?? "keine Antwort");
  const hinweis = text.replace(/```[\s\S]*?```/g, "").replace(/\{[\s\S]*\}/, "").trim().slice(0, 300);
  return { start: alt?.start ?? naechsterMontag(), erstellt: new Date().toISOString(), antworten: a, wochen: pruefePlan(text, a), vorschlag: true, hinweis: hinweis || undefined };
}

export async function ladePlan(sb: SupabaseClient): Promise<{ plan: TrainingPlan | null; favoriten: string[] }> {
  const s = await loadSettings(sb);
  return { plan: (s.trainingPlan as TrainingPlan | undefined) ?? null, favoriten: Array.isArray(s.favSports) ? s.favSports : [] };
}

export async function speicherePlan(sb: SupabaseClient, plan: TrainingPlan | null) {
  const s = await loadSettings(sb);
  const neu = { ...s };
  if (plan) neu.trainingPlan = plan;
  else delete neu.trainingPlan;
  return saveSettings(sb, neu);
}

// Einheiten ab heute als geplante Einheiten in den Kalender (bestehende bleiben unberührt)
export async function inKalender(sb: SupabaseClient, plan: TrainingPlan): Promise<{ n: number; fehler?: string }> {
  const heute = isoDay();
  const rows: Record<string, unknown>[] = [];
  for (const w of plan.wochen)
    for (const e of w.einheiten) {
      const day = einheitTag(plan.start, w.nr, e.tag);
      if (day < heute) continue;
      const core = sportCore(e.sport);
      rows.push({ day, sport: core, source: "eigen", status: "geplant", note: `Plan: ${e.min} min${e.warum ? " · " + e.warum : ""}`.slice(0, 200), ...(core === "sonstiges" ? { sport_label: sportLabel(e.sport).slice(0, 40) } : {}) });
    }
  if (!rows.length) return { n: 0 };
  let { error } = await sb.from("planned_sessions").upsert(rows, { onConflict: "user_id,day,sport,source", ignoreDuplicates: true });
  // Spalte sport_label fehlt noch (Migration nicht gelaufen): ohne eigenen Namen speichern
  if (error && /sport_label/.test(error.message)) ({ error } = await sb.from("planned_sessions").upsert(rows.map(({ sport_label: _l, ...r }) => r), { onConflict: "user_id,day,sport,source", ignoreDuplicates: true }));
  return error ? { n: 0, fehler: error.message } : { n: rows.length };
}
