"use client";

// Coach-Trainingsplan (Paket E): fünf Fragen, der Coach schlägt einen Plan über 4 bis 12 Wochen vor.
// Der Plan liegt in den Einstellungen (settings.data.trainingPlan), keine eigene Tabelle.
// Die App prüft die Antwort des Coachs (nur Sportarten aus dem Katalog, gültige Tage, Dauer, Wochenzahl)
// und speichert erst nach „Annehmen“. In den Kalender kommt er nur auf Tipp.
import type { SupabaseClient } from "@supabase/supabase-js";
import { isoDay } from "@/lib/dates";
import { KATALOG, sportByKey } from "@/lib/sportKatalog";
import { KATALOG as UEBUNGEN, KARATE_GRUPPEN } from "@/lib/uebungenKatalog";
import { buildCoachContext } from "@/lib/coachContext";
import { fromIso, loadSettings, saveSettings, SPORTS, WEEKDAY_LABELS, type Sport } from "@/lib/training";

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

// ziel = erstes Ziel (alte Pläne und Abwärtskompatibilität), ziele = alle gewählten Ziele (neu)
export type PlanAntworten = { ziel: string; ziele?: string[]; tage: number[]; dauer: number; favoriten: string[]; einschraenkung: string; wochen: number };
export const zielKeys = (a: PlanAntworten): string[] => (a.ziele?.length ? a.ziele : a.ziel ? [a.ziel] : []);
export const zielLabels = (a: PlanAntworten): string => zielKeys(a).map((k) => ZIELE.find((z) => z.key === k)?.label ?? k).join(" + ");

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
  const ziele = zielKeys(a).map((k) => ZIELE.find((z) => z.key === k)?.label ?? k);
  const ziel = ziele.join(", ");
  const kurz = alt ? "\nBisheriger Plan (Kurzform): " + alt.wochen.map((w) => `W${w.nr}: ${w.einheiten.map((e) => `${e.tag}${e.sport}${e.min}`).join(" ")}`).join("; ") : "";
  return [
    `Erstelle einen Trainingsplan über ${a.wochen} Wochen.`,
    `${ziele.length > 1 ? "Ziele (gleichzeitig, auf alle hinarbeiten)" : "Ziel"}: ${ziel}. Mögliche Tage: ${a.tage.map((t) => WEEKDAY_LABELS[t - 1]).join(", ")} (Tag 1 = Montag). Dauer je Einheit: etwa ${a.dauer} Minuten.`,
    `Gern gemachte Sportarten (Schlüssel): ${a.favoriten.join(", ") || "keine Angabe"}.`,
    ziele.includes("Karate-Prüfung") ? `Für Kraft-Einheiten dürfen im Feld „warum“ passende Karate-Kraftübungen genannt werden: ${KARATE_GRUPPEN.map((g) => `${g}: ${UEBUNGEN.filter((u) => u.karate === g).map((u) => u.name).join(", ")}`).join("; ")}.` : "",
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

function kalenderZeilen(plan: TrainingPlan, nurWoche?: number): Record<string, unknown>[] {
  const heute = isoDay();
  const rows: Record<string, unknown>[] = [];
  for (const w of plan.wochen) {
    if (nurWoche && w.nr !== nurWoche) continue;
    for (const e of w.einheiten) {
      const day = einheitTag(plan.start, w.nr, e.tag);
      if (day < heute) continue;
      const core = sportCore(e.sport);
      rows.push({ day, sport: core, source: "eigen", status: "geplant", note: `Plan: ${e.min} min${e.warum ? " · " + e.warum : ""}`.slice(0, 200), ...(core === "sonstiges" ? { sport_label: sportLabel(e.sport).slice(0, 40) } : {}) });
    }
  }
  return rows;
}

async function zeilenSpeichern(sb: SupabaseClient, rows: Record<string, unknown>[]): Promise<{ n: number; fehler?: string }> {
  if (!rows.length) return { n: 0 };
  // Mehrere Einheiten je Tag und Sportart sind erlaubt: bereits vorhandene Zeilen (Tag, Sportart, Herkunft) bleiben unberührt, nur fehlende kommen dazu
  const tage = rows.map((r) => r.day as string).sort();
  const { data: da, error: e0 } = await sb.from("planned_sessions").select("day, sport, source").gte("day", tage[0]).lte("day", tage[tage.length - 1]);
  if (e0) return { n: 0, fehler: e0.message };
  const habe = new Set((da ?? []).map((x) => `${x.day}|${x.sport}|${x.source}`));
  const neu = rows.filter((r) => !habe.has(`${r.day}|${r.sport}|${r.source}`));
  if (!neu.length) return { n: 0 };
  let { error } = await sb.from("planned_sessions").insert(neu);
  // Spalte sport_label fehlt noch (Migration nicht gelaufen): ohne eigenen Namen speichern
  if (error && /sport_label/.test(error.message)) ({ error } = await sb.from("planned_sessions").insert(neu.map(({ sport_label: _l, ...r }) => r)));
  return error ? { n: 0, fehler: error.message } : { n: neu.length };
}

// Einheiten ab heute als geplante Einheiten in den Kalender (bestehende bleiben unberührt)
export async function inKalender(sb: SupabaseClient, plan: TrainingPlan): Promise<{ n: number; fehler?: string }> {
  return zeilenSpeichern(sb, kalenderZeilen(plan));
}

// Eine geänderte Woche im Kalender nachziehen: nur wenn die alten Einheiten dieser Woche dort schon stehen
export async function kalenderNachziehen(sb: SupabaseClient, alt: TrainingPlan, neu: TrainingPlan, woche: number): Promise<void> {
  const heute = isoDay();
  let vorhanden = false;
  for (const row of kalenderZeilen(alt, woche)) {
    const { data } = await sb.from("planned_sessions").delete().eq("day", row.day as string).eq("sport", row.sport as string).eq("source", "eigen").eq("status", "geplant").like("note", "Plan:%").select("day");
    if (data?.length) vorhanden = true;
  }
  if (vorhanden) await zeilenSpeichern(sb, kalenderZeilen(neu, woche).filter((r) => (r.day as string) >= heute));
}

// ---------- Darstellung (Zeitstrahl und Kalender)

// Sportarten aus „Mind & Body“ laufen in der Farbfamilie Mobility (Violett), alle anderen nach ihrem Bereich
export const planFarbe = (key: string): string => {
  const s = sportByKey(key);
  if (s?.gruppe === "Mind & Body") return "var(--mobility)";
  return SPORTS[sportCore(key)].color;
};

// Intensität 1 bis 3: leicht, normal, lang
export const planStufe = (e: PlanEinheit): 1 | 2 | 3 => (e.leicht ? 1 : e.min >= 60 ? 3 : 2);

export const wochenMinuten = (w: PlanWoche): number => w.einheiten.reduce((a, e) => a + e.min, 0);

// Entlastungswoche: deutlich weniger Minuten als der Schnitt oder alle Einheiten leicht
export function entlastungsWochen(plan: TrainingPlan): Set<number> {
  const out = new Set<number>();
  for (const w of plan.wochen) if (w.einheiten.length && w.einheiten.every((e) => e.leicht)) out.add(w.nr);
  return out;
}

// Woche, in der heute liegt (1-basiert), sonst 1
export function aktuelleWoche(plan: TrainingPlan, heute = isoDay()): number {
  for (const w of plan.wochen) if (heute >= einheitTag(plan.start, w.nr, 1) && heute <= einheitTag(plan.start, w.nr, 7)) return w.nr;
  return 1;
}

// ---------- Coach ändert eine Woche (Vorschau, gespeichert wird erst nach „Übernehmen“)

export const SCHNELLANTWORTEN = [
  { key: "muede", label: "Zu müde", text: "Ich bin zu müde für diese Einheit. Mach sie leichter oder kürzer." },
  { key: "termin", label: "Termin dazwischen", text: "An diesem Tag habe ich einen Termin. Verschiebe die Einheit auf einen passenden Tag dieser Woche." },
  { key: "leichter", label: "Heute leichter", text: "Mach diese Einheit leichter." },
  { key: "verschieben", label: "Verschieben", text: "Verschiebe diese Einheit auf einen anderen Tag dieser Woche." },
  { key: "andere", label: "Andere Sportart", text: "Wähle eine andere Sportart für diese Einheit." },
];

export type Unterschied = { tag: number; vorher?: PlanEinheit; nachher?: PlanEinheit };
export function unterschiede(alt: PlanWoche, neu: PlanWoche): Unterschied[] {
  const out: Unterschied[] = [];
  for (let tag = 1; tag <= 7; tag++) {
    const a = alt.einheiten.find((e) => e.tag === tag);
    const b = neu.einheiten.find((e) => e.tag === tag);
    if (!a && !b) continue;
    if (a && b && a.sport === b.sport && a.min === b.min && !!a.leicht === !!b.leicht) continue;
    out.push({ tag, vorher: a, nachher: b });
  }
  return out;
}

export function einheitText(e: PlanEinheit): string {
  return `${sportLabel(e.sport)} ${e.min} Min${e.leicht ? " · leicht" : ""}`;
}

// Der Coach ändert eine Woche. Antwort: neue Woche und ein Satz dazu. Die App prüft wie beim ganzen Plan.
export async function wocheAnpassen(sb: SupabaseClient, plan: TrainingPlan, woche: number, wunsch: string, tagInfo: string): Promise<{ woche: PlanWoche; satz: string }> {
  const alt = plan.wochen.find((w) => w.nr === woche);
  if (!alt) throw new Error("Diese Woche gibt es nicht.");
  const a: PlanAntworten = { ...plan.antworten, wochen: 1, tage: [1, 2, 3, 4, 5, 6, 7] };
  const kurz = alt.einheiten.map((e) => `Tag ${e.tag} ${e.sport} ${e.min} Min${e.leicht ? " leicht" : ""}`).join("; ");
  const text = [
    `Überarbeite genau eine Woche eines bestehenden Plans. Gib im JSON nur diese eine Woche zurück.`,
    `Woche ${woche} ab ${einheitTag(plan.start, woche, 1)}, Fokus: ${alt.fokus || "ohne"}. Bisher: ${kurz}.`,
    tagInfo ? `Tage dieser Woche (Datum, Zyklusphase): ${tagInfo}` : "",
    `Wunsch: ${wunsch.slice(0, 300)}`,
    `Beginne mit einem ruhigen Satz, der deine Änderung begründet. Ändere nur, was der Wunsch verlangt, alle anderen Einheiten bleiben gleich.`,
  ].filter(Boolean).join("\n");
  const ctx = await buildCoachContext().catch(() => "");
  const { data, error } = await sb.functions.invoke("coach", { body: { mode: "plan", message: text, context: ctx } });
  const detail = await fehlerText(error, data);
  const antwort = (data as { answer?: string } | null)?.answer?.trim();
  if (detail || !antwort) throw new Error(detail ?? "keine Antwort");
  const satz = antwort.replace(/```[\s\S]*?```/g, "").replace(/\{[\s\S]*\}/, "").trim().slice(0, 300);
  const neu = pruefePlan(antwort, a)[0];
  return { woche: { nr: woche, fokus: alt.fokus, einheiten: neu.einheiten }, satz };
}

export function mitWoche(plan: TrainingPlan, neu: PlanWoche): TrainingPlan {
  return { ...plan, wochen: plan.wochen.map((w) => (w.nr === neu.nr ? neu : w)) };
}
