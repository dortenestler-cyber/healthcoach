"use client";

// Automatischer Coach-Vorschlag zum Trainingsplan (Konzept: trainingsplan/konzept-coach-vorschlag.md).
// Ablauf: Vorprüfung ohne KI (Readiness, Symptome, Krankheit, Verletzung) → nur bei Abweichung ein Coach-Aufruf.
// Höchstens ein Vorschlag pro Tag, höchstens 15 Aufrufe im Monat, nur Einheiten der nächsten 3 Tage.
// Gespeichert in settings.data.planVorschlag. Fehlt der Coach oder schlägt der Aufruf fehl, bleibt es bei einem Satz nach festen Regeln.
import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dayRule } from "@/lib/cycle";
import { isoDay } from "@/lib/dates";
import type { Illness, Injury } from "@/lib/health";
import type { Data } from "@/lib/insights";
import { getCoachPrefs } from "@/lib/prefs";
import { supabase } from "@/lib/supabase";
import { healthEffect, loadSettings, saveSettings } from "@/lib/training";
import { einheitTag, kalenderNachziehen, speicherePlan, sportCore, wocheAnpassen, mitWoche, unterschiede, type PlanWoche, type TrainingPlan, type Unterschied } from "@/lib/trainingsplan";
import { tagInfoText } from "@/components/training/PlanDarstellung";

export type VorschlagModus = "aus" | "warn" | "normal";
export const MODI: { key: VorschlagModus; label: string }[] = [
  { key: "aus", label: "Aus" },
  { key: "warn", label: "Nur bei Warnzeichen" },
  { key: "normal", label: "Normal" },
];
export const MONATS_LIMIT = 15;
const TAGE_VORAUS = 3; // heute und die zwei folgenden Tage

export type Vorschlag = {
  day: string;
  key: string;
  status: "offen" | "angenommen" | "abgelehnt" | "kein-bedarf" | "regel";
  stufe: "warn" | "normal";
  grund: string;
  woche?: PlanWoche; // geänderte Woche, nur mit Änderungen der nächsten 3 Tage
  satz: string;
  erstellt: string;
};
type Speicher = { vorschlag?: Vorschlag; monat?: { key: string; n: number }; abgelehntInFolge?: number };

export const ladeModus = async (sb: SupabaseClient): Promise<VorschlagModus> => {
  const s = await loadSettings(sb);
  const m = s.planVorschlagModus;
  return m === "aus" || m === "warn" || m === "normal" ? m : "warn";
};
export async function speichereModus(sb: SupabaseClient, m: VorschlagModus) {
  const s = await loadSettings(sb);
  return saveSettings(sb, { ...s, planVorschlagModus: m });
}

async function schreibe(sb: SupabaseClient, aendern: (alt: Speicher) => Speicher) {
  const s = await loadSettings(sb);
  return saveSettings(sb, { ...s, planVorschlag: aendern((s.planVorschlag as Speicher | undefined) ?? {}) });
}

// Vorprüfung: Was weicht ab? Reine Rechnung, kein Netzwerk.
export function vorpruefung(plan: TrainingPlan, data: Data, today: string, modus: VorschlagModus, abgelehntInFolge: number, illness: Illness | null, injuries: Injury[]) {
  const tage = Array.from({ length: TAGE_VORAUS }, (_, i) => isoDay(new Date(new Date(today + "T12:00:00").getTime() + i * 864e5)));
  const naechste = plan.wochen.flatMap((w) => w.einheiten.map((e) => ({ w: w.nr, e, day: einheitTag(plan.start, w.nr, e.tag) }))).filter((x) => tage.includes(x.day));
  if (!naechste.length) return null;
  const rule = dayRule(today, data, []);
  if (rule.level === "warnzeichen") return null; // nur ärztlicher Hinweis, kein Planvorschlag
  const harte = naechste.filter((x) => !x.e.leicht);
  const eff = naechste.some((x) => { const f = healthEffect(sportCore(x.e.sport), x.day, illness, injuries); return f?.kind === "pause" || f?.kind === "gesperrt"; });
  const checkin = data.checkins.some((c) => c.day === today);
  let grund: string | null = null;
  let stufe: "warn" | "normal" = "warn";
  if (rule.level === "infekt") grund = rule.title;
  else if (eff) grund = "Krankheit oder Verletzung betrifft eine Einheit";
  else if (!rule.readiness.missing && rule.readiness.stage === "erholen") grund = "Erholung sehr niedrig";
  else if (modus === "normal" && checkin && abgelehntInFolge < 2 && harte.length) {
    stufe = "normal";
    if (!rule.readiness.missing && rule.readiness.stage === "behutsam") grund = "Erholung eher niedrig";
    else if (rule.throttle) grund = "Symptome und niedrige HRV";
  }
  if (!grund) return null;
  const erste = (stufe === "warn" ? naechste : harte)[0] ?? naechste[0];
  return { grund, stufe, woche: erste.w, tage, rulesatz: rule.text };
}

const laufend = new Map<string, Promise<Vorschlag | null>>();

export function pruefeAuto(sb: SupabaseClient, data: Data): Promise<Vorschlag | null> {
  const today = isoDay();
  const k = "auto-" + today;
  const l = laufend.get(k);
  if (l) return l;
  const p = (async () => {
    if (!getCoachPrefs().on) return null;
    const s = await loadSettings(sb);
    const modus = await ladeModus(sb);
    const plan = s.trainingPlan as TrainingPlan | undefined;
    if (modus === "aus" || !plan || plan.vorschlag) return null;
    const sp = (s.planVorschlag as Speicher | undefined) ?? {};
    if (sp.vorschlag?.day === today) return sp.vorschlag; // höchstens ein Vorschlag pro Tag
    const monat = today.slice(0, 7);
    const n = sp.monat?.key === monat ? sp.monat.n : 0;
    if (n >= MONATS_LIMIT) return null;
    const [il, inj] = await Promise.all([sb.from("illnesses").select("*").is("ended_on", null).limit(1), sb.from("injuries").select("*").is("ended_on", null)]);
    const v = vorpruefung(plan, data, today, modus, sp.abgelehntInFolge ?? 0, ((il.data ?? []) as Illness[])[0] ?? null, (inj.data ?? []) as Injury[]);
    if (!v) return null;
    const key = `${today}|${v.grund}`;
    const basis: Vorschlag = { day: today, key, status: "offen", stufe: v.stufe, grund: v.grund, satz: "", erstellt: new Date().toISOString() };
    try {
      const wunsch = `Automatische Prüfung wegen: ${v.grund}. Ändere nur Einheiten in diesen Tagen: ${v.tage.join(", ")}. Mache sie leichter oder kürzer, verschiebe oder lasse sie weg, wenn es nötig ist. Alle anderen Einheiten bleiben gleich. Wenn nichts nötig ist, gib die Woche unverändert zurück.`;
      const r = await wocheAnpassen(sb, plan, v.woche, wunsch, tagInfoText(plan, v.woche, data.diary));
      const alt = plan.wochen.find((w) => w.nr === v.woche)!;
      // Nur Änderungen der nächsten 3 Tage übernehmen
      const erlaubt = new Set(v.tage);
      let neu: PlanWoche = alt;
      for (const d of unterschiede(alt, r.woche)) {
        if (!erlaubt.has(einheitTag(plan.start, v.woche, d.tag))) continue;
        neu = { ...neu, einheiten: [...neu.einheiten.filter((e) => e.tag !== d.tag), ...(d.nachher ? [d.nachher] : [])].sort((a, b) => a.tag - b.tag) };
      }
      const hat = unterschiede(alt, neu).length > 0;
      const erg: Vorschlag = { ...basis, status: hat ? ("offen" as const) : ("kein-bedarf" as const), woche: hat ? neu : undefined, satz: r.satz };
      await schreibe(sb, (o) => ({ ...o, vorschlag: erg, monat: { key: monat, n: n + 1 } }));
      return erg;
    } catch {
      // Ohne Coach: Satz nach festen Regeln, nicht gespeichert und nicht gezählt
      return { ...basis, status: "regel" as const, satz: v.rulesatz };
    }
  })().finally(() => setTimeout(() => laufend.delete(k), 5000));
  laufend.set(k, p);
  return p;
}

export async function vorschlagAnnehmen(sb: SupabaseClient, v: Vorschlag): Promise<string | null> {
  if (!v.woche) return null;
  const s = await loadSettings(sb);
  const basis = s.trainingPlan as TrainingPlan | undefined;
  if (!basis) return "Kein Plan gefunden.";
  const neu = mitWoche(basis, v.woche);
  const { error } = await speicherePlan(sb, neu);
  if (error) return "Das hat nicht geklappt: " + error.message;
  await kalenderNachziehen(sb, basis, neu, v.woche.nr);
  await schreibe(sb, (o) => ({ ...o, vorschlag: { ...v, status: "angenommen" }, abgelehntInFolge: 0 }));
  return null;
}

export async function vorschlagAblehnen(sb: SupabaseClient, v: Vorschlag) {
  await schreibe(sb, (o) => ({ ...o, vorschlag: v.status === "regel" ? o.vorschlag : { ...v, status: "abgelehnt" }, abgelehntInFolge: v.status === "regel" ? o.abgelehntInFolge : (o.abgelehntInFolge ?? 0) + 1 }));
}

export function diffsVon(plan: TrainingPlan, v: Vorschlag): Unterschied[] {
  const alt = v.woche ? plan.wochen.find((w) => w.nr === v.woche!.nr) : undefined;
  return alt && v.woche ? unterschiede(alt, v.woche) : [];
}

// Hook: prüft einmal, sobald die Tagesdaten da sind
export function usePlanVorschlag(data: Data | null) {
  const [v, setV] = useState<Vorschlag | null>(null);
  const [plan, setPlan] = useState<TrainingPlan | null>(null);
  const laden = useCallback(async () => {
    const sb = supabase();
    if (!sb || !data) return;
    try {
      const erg = await pruefeAuto(sb, data);
      if (erg) setPlan(((await loadSettings(sb)).trainingPlan as TrainingPlan | undefined) ?? null);
      setV(erg);
    } catch {
      // still bleiben, der Plan funktioniert auch ohne
    }
  }, [data]);
  useEffect(() => {
    void laden();
  }, [laden]);
  return { v, plan, setV, neuLaden: laden };
}
