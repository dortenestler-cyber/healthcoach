// Ursachen-Motor (Konzept coach-gedaechtnis, 13.12.): Weicht ein Wert vom eigenen Bereich ab, schaut die App, was am Vortag
// anders war. Reine Berechnungen ohne Netzwerk, keine KI. Zusammenhänge aus den eigenen Daten, keine Beweise.
// Garmin ordnet eine Nacht dem Aufwachtag zu: Gewohnheit am Tag X → Nacht danach = Werte von Tag X+1 (wie lib/habitStats.ts).
// Der Vergleich „mit und ohne“ läuft innerhalb derselben Zyklusphase, wenn es dort genug Nächte gibt.

import { ALL_SYMPTOMS, INFLUENCES } from "@/lib/catalog";
import { cycleToday, groupOf, type PhaseGroup } from "@/lib/cycle";
import { baselineFor, metricBaseline, positionIn, RANGE_PHASE_NAMES } from "@/lib/baseline";
import { HARD_DAY_PCT, cycleInfo, loadPercent, type Data } from "@/lib/insights";
import { METRICS, type Daily } from "@/lib/garmin";
import { sleepScores } from "@/lib/schlaf";

export const MIN_NAECHTE = 5; // so viele Nächte braucht jede Seite des Vergleichs (Entscheidung Dodo 13.12.)
export const MIN_T = 2.5; // Unterschied zwischen mit und ohne, gemessen in Standardfehlern
export const MIN_ANTEIL = 0.6; // mindestens so viele Nächte mit schlechterem Wert als der Schnitt ohne
export const MAX_GENANNT = 2;
const ZYKLUS_ABSTAND = 0.03; // Zyklusbereich muss mindestens 3 % schlechter liegen als der 30-Tage-Bereich

export type WertKey = "schlaf" | "hrv" | "ruhepuls";
export const WERTE: Record<WertKey, { label: string; hoeherBesser: boolean; seite: string; detail: string }> = {
  schlaf: { label: "Schlaf", hoeherBesser: true, seite: "/heute/schlaf", detail: "dein Schlaf" },
  hrv: { label: "HRV", hoeherBesser: true, seite: "/heute/readiness", detail: "deine HRV" },
  ruhepuls: { label: "Ruhepuls", hoeherBesser: false, seite: "/heute/readiness", detail: "dein Ruhepuls" },
};
export const WERT_KEYS = Object.keys(WERTE) as WertKey[];

export type Stufe = "wirkt" | "zu_frueh" | "kein_unterschied";
export type Kandidat = { key: string; label: string; nach: string; art: "gewohnheit" | "symptom" | "training"; days: Set<string> };
export type Grund = {
  key: string;
  label: string;
  nach: string; // „Nach Alkohol“
  art: Kandidat["art"] | "zyklus";
  stufe: Stufe;
  detail: string; // z. B. „2 Gläser“ oder „Bereich tiefer“
  mit: number | null;
  ohne: number | null;
  nMit: number;
  nOhne: number;
  schlecht: number; // Nächte mit schlechterem Wert als der Schnitt ohne
  t: number;
  bereinigt: boolean; // Vergleich nur innerhalb derselben Zyklusphase
};
export type Abweichung = { wert: WertKey; day: string; value: number; lo: number; hi: number; median: number };
export type Erklaerung = { abweichung: Abweichung; gruende: Grund[]; genannt: Grund[]; zyklusTag: number | null };

const NACH: Record<string, string> = {
  alkohol: "Alkohol",
  sauna: "Sauna",
  koffein_nach_14: "Koffein nach 14 Uhr",
  stress: "Stress",
  sport: "Sport",
  wenig_trinken: "wenig Trinken",
  schwitzen: "viel Schwitzen",
  hart: "hartem Training",
};

export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

// Reihen je Wert: Tag → Wert (Schlaf: eigener Gesamtwert, sonst Garmin)
export function werteReihen(data: Data): Record<WertKey, Map<string, number>> {
  const ss = sleepScores(data);
  const von = (f: (d: Daily) => number | null | undefined) => {
    const m = new Map<string, number>();
    for (const d of data.daily) {
      const v = f(d);
      if (typeof v === "number" && Number.isFinite(v)) m.set(d.day, v);
    }
    return m;
  };
  return { schlaf: new Map(ss), hrv: von((d) => d.hrv_last_night), ruhepuls: von((d) => d.resting_hr) };
}

// Mögliche Gründe: Gewohnheiten, harte Trainingstage, Symptome (außer Nachtschweiß, der ist die Folge). Eigene Gewohnheiten über labels.
export function kandidaten(data: Data, labels: Record<string, string> = {}): Kandidat[] {
  const out: Kandidat[] = [];
  const keys = new Set<string>(INFLUENCES.map((i) => i.key));
  for (const d of data.diary) for (const k of d.influences ?? []) keys.add(k);
  keys.delete("koffein"); // alter Eintrag ohne Uhrzeit
  for (const key of keys) {
    const days = new Set(data.diary.filter((d) => d.influences?.includes(key)).map((d) => d.day));
    if (!days.size) continue;
    const label = INFLUENCES.find((i) => i.key === key)?.label ?? labels[key] ?? key;
    out.push({ key, label, nach: NACH[key] ?? label, art: "gewohnheit", days });
  }
  const hart = new Set<string>();
  const dayList = new Set(data.daily.map((d) => d.day));
  for (const day of dayList) if (loadPercent(day, data.daily, data.acts) >= HARD_DAY_PCT) hart.add(day);
  if (hart.size) out.push({ key: "hart", label: "Hartes Training", nach: NACH.hart, art: "training", days: hart });
  for (const s of ALL_SYMPTOMS) {
    if (s.key === "nacht") continue;
    const days = new Set(data.diary.filter((d) => (d.symptoms?.[s.key] ?? 0) > 0).map((d) => d.day));
    if (days.size) out.push({ key: "s_" + s.key, label: s.label, nach: s.label, art: "symptom", days });
  }
  return out;
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const sd = (v: number[], m: number) => (v.length > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)) : 0);
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

type Ctx = { data: Data; reihen: Record<WertKey, Map<string, number>>; phase: Map<string, PhaseGroup | null> };
export function ctxFor(data: Data): Ctx {
  return { data, reihen: werteReihen(data), phase: new Map() };
}
const phaseAt = (c: Ctx, day: string): PhaseGroup | null => {
  if (!c.phase.has(day)) c.phase.set(day, groupOf(cycleToday(day, c.data.diary).phase));
  return c.phase.get(day)!;
};

// Wie wirkt der Kandidat auf den Wert in der Nacht danach? phaseDay: Tag, dessen Zyklusphase beim Vergleich gilt (sonst alle Tage).
export function wirkung(c: Ctx, k: Kandidat, wert: WertKey, phaseDay?: string): Omit<Grund, "key" | "label" | "nach" | "art" | "detail"> {
  const reihe = c.reihen[wert];
  const hb = WERTE[wert].hoeherBesser;
  const eingetragen = new Set(c.data.diary.filter((d) => !d.garminOnly).map((d) => d.day));
  const sick = c.data.sick;
  const phase = phaseDay ? phaseAt(c, phaseDay) : null;
  const sammle = (nurPhase: boolean) => {
    const mit: number[] = [];
    const ohne: number[] = [];
    for (const [x, v] of reihe) {
      const vor = addDays(x, -1);
      if (sick?.has(x)) continue;
      if (nurPhase && phaseAt(c, vor) !== phase) continue;
      if (k.days.has(vor)) mit.push(v);
      else if (eingetragen.has(vor)) ohne.push(v);
    }
    return { mit, ohne };
  };
  let bereinigt = false;
  let s = sammle(false);
  if (phase) {
    const p = sammle(true);
    if (p.mit.length >= MIN_NAECHTE && p.ohne.length >= MIN_NAECHTE) {
      s = p;
      bereinigt = true;
    }
  }
  const { mit, ohne } = s;
  const leer = { mit: null, ohne: null, nMit: mit.length, nOhne: ohne.length, schlecht: 0, t: 0, bereinigt };
  if (mit.length < MIN_NAECHTE || ohne.length < MIN_NAECHTE) return { ...leer, stufe: "zu_frueh" };
  const mm = mean(mit);
  const mo = mean(ohne);
  const se = Math.sqrt(sd(mit, mm) ** 2 / mit.length + sd(ohne, mo) ** 2 / ohne.length);
  const diff = hb ? mo - mm : mm - mo; // positiv = schlechter mit dem Kandidaten
  const t = se > 0 ? diff / se : 0;
  const med = median(ohne);
  const schlecht = mit.filter((v) => (hb ? v < med : v > med)).length;
  const wirkt = diff > 0 && t >= MIN_T && schlecht / mit.length >= MIN_ANTEIL;
  return { mit: mm, ohne: mo, nMit: mit.length, nOhne: ohne.length, schlecht, t, bereinigt, stufe: wirkt ? "wirkt" : "kein_unterschied" };
}

// Weicht der Wert dieses Tages nach der schlechten Seite vom eigenen (aktiven) Bereich ab?
export function abweichung(data: Data, day: string, wert: WertKey): Abweichung | null {
  const v = werteReihen(data)[wert].get(day);
  return abweichungMit(data, day, wert, v);
}
function abweichungMit(data: Data, day: string, wert: WertKey, v: number | undefined): Abweichung | null {
  if (v === undefined) return null;
  const ctx = { diary: data.diary, sick: data.sick };
  const key = wert === "schlaf" ? null : wert;
  // Schlaf: Bereich aus dem eigenen Gesamtwert, nicht aus Garmin
  let range = null as null | { lo: number; hi: number; median: number; n: number; stable: boolean };
  if (key) range = metricBaseline(key, data.daily, ctx, day).active;
  else {
    const ss = sleepScores(data);
    const pts = data.daily.map((d) => ({ day: d.day, value: ss.get(d.day) ?? null }));
    range = baselineForSeries(pts, day, data);
  }
  if (!range || !range.stable) return null;
  const pos = positionIn(v, range);
  const schlecht = WERTE[wert].hoeherBesser ? pos === "unter" : pos === "über";
  return schlecht ? { wert, day, value: v, lo: range.lo, hi: range.hi, median: range.median } : null;
}
function baselineForSeries(pts: { day: string; value: number | null }[], day: string, data: Data) {
  return baselineFor(pts, day, { diary: data.diary, sick: data.sick }, true).active;
}

// Zyklus als Hintergrund: liegt der Bereich der heutigen Phase schlechter als der 30-Tage-Bereich?
function zyklusGrund(data: Data, day: string, wert: WertKey): Grund | null {
  const ctx = { diary: data.diary, sick: data.sick };
  let b;
  if (wert === "schlaf") {
    const ss = sleepScores(data);
    b = baselineFor(data.daily.map((d) => ({ day: d.day, value: ss.get(d.day) ?? null })), day, ctx, true);
  } else b = metricBaseline(wert, data.daily, ctx, day);
  if (!b.phase || !b.range || !b.phaseKey) return null;
  const d = b.phase.median - b.range.median;
  const schlechter = WERTE[wert].hoeherBesser ? -d : d;
  if (schlechter < Math.abs(b.range.median) * ZYKLUS_ABSTAND) return null;
  const tag = cycleInfo(day, data.diary).cycleDay;
  const hoeher = d > 0;
  return {
    key: "zyklus", label: tag ? `Zyklustag ${tag}` : RANGE_PHASE_NAMES[b.phaseKey], nach: "Zyklus", art: "zyklus", stufe: "wirkt",
    detail: hoeher ? "Bereich höher" : "Bereich tiefer", mit: b.phase.median, ohne: b.range.median, nMit: b.phase.n, nOhne: b.range.n, schlecht: 0, t: 0, bereinigt: true,
  };
}

// Warum ist der Wert heute so? Gründe sind, was am Vortag war (alle mit Stufe), genannt werden höchstens zwei mit Stufe „wirkt“.
export function erklaere(data: Data, day: string, wert: WertKey, labels: Record<string, string> = {}, ctx: Ctx = ctxFor(data)): Erklaerung | null {
  const ab = abweichungMit(data, day, wert, ctx.reihen[wert].get(day));
  if (!ab) return null;
  const vortag = addDays(day, -1);
  const gruende: Grund[] = [];
  for (const k of kandidaten(data, labels)) {
    if (!k.days.has(vortag)) continue;
    gruende.push({ key: k.key, label: k.label, nach: k.nach, art: k.art, detail: "", ...wirkung(ctx, k, wert, vortag) });
  }
  const z = zyklusGrund(data, day, wert);
  if (z) gruende.push(z);
  const rang = (g: Grund) => (g.stufe === "wirkt" ? 0 : g.stufe === "zu_frueh" ? 1 : 2);
  gruende.sort((a, b) => rang(a) - rang(b) || b.t - a.t);
  return { abweichung: ab, gruende, genannt: gruende.filter((g) => g.stufe === "wirkt").slice(0, MAX_GENANNT), zyklusTag: cycleInfo(day, data.diary).cycleDay };
}

// Alle Zusammenhänge, die bei dir wirken (für das Gedächtnis): Kandidat × Wert
export type Muster = { schluessel: string; kandidat: Kandidat; wert: WertKey; g: ReturnType<typeof wirkung> };
export function alleMuster(data: Data, labels: Record<string, string> = {}): Muster[] {
  const c = ctxFor(data);
  const out: Muster[] = [];
  for (const k of kandidaten(data, labels)) {
    for (const w of WERT_KEYS) {
      const g = wirkung(c, k, w);
      if (g.stufe === "wirkt") out.push({ schluessel: `${k.key}:${w}`, kandidat: k, wert: w, g });
    }
  }
  return out;
}

export const musterText = (m: Muster) => {
  const n = m.kandidat.nach;
  return m.wert === "schlaf" ? `Nach ${n} ist dein Schlaf schlechter.` : m.wert === "hrv" ? `Nach ${n} sinkt deine HRV in der Nacht.` : `Nach ${n} ist dein Ruhepuls in der Nacht höher.`;
};
export const musterGrundlage = (m: Muster) => `Grundlage ${m.g.nMit} Nächte mit, ${m.g.nOhne} ohne`;

// Beim Eintragen: gibt es zu diesem Eintrag ein eigenes Muster? Dann ein Satz, sonst null (der Coach bleibt still).
export type Reaktion = { wert: WertKey; schlecht: number; nMit: number; text: string };
export function reaktionAufEintrag(data: Data, kandidatKey: string, day: string, labels: Record<string, string> = {}): Reaktion | null {
  const k = kandidaten(data, labels).find((x) => x.key === kandidatKey);
  if (!k) return null;
  const c = ctxFor(data);
  let best: Reaktion | null = null;
  for (const w of WERT_KEYS) {
    const g = wirkung(c, k, w, day);
    if (g.stufe !== "wirkt") continue;
    const vergleich = WERTE[w].hoeherBesser ? "unter" : "über";
    const text = `Danach lag ${WERTE[w].detail} in ${g.schlecht} von ${g.nMit} Nächten ${vergleich} dem Üblichen.`;
    if (!best || g.schlecht / g.nMit > best.schlecht / best.nMit) best = { wert: w, schlecht: g.schlecht, nMit: g.nMit, text };
  }
  return best;
}

// Text für den Morgen-Banner
export function bannerText(e: Erklaerung): { titel: string; text: string } {
  const { abweichung: a } = e;
  const w = WERTE[a.wert];
  const fmt = (v: number) => (a.wert === "schlaf" ? String(Math.round(v)) : METRICS[a.wert].fmt(v).replace(/ (ms|bpm)$/, ""));
  const titel = `${w.label} ${fmt(a.value)}, sonst um ${fmt(a.median)}`;
  const teile: string[] = [];
  const habit = e.genannt.find((g) => g.art !== "zyklus");
  if (habit) {
    const wo = habit.art === "gewohnheit" ? `Gestern ${habit.label}.` : habit.art === "training" ? "Gestern ein harter Trainingstag." : `Gestern ${habit.label}.`;
    teile.push(`${wo} In ${habit.schlecht} von ${habit.nMit} solchen Nächten lag ${w.detail} ${w.hoeherBesser ? "unter" : "über"} dem Üblichen.`);
  }
  if (e.genannt.some((g) => g.art === "zyklus") && e.zyklusTag) teile.push(`Zyklustag ${e.zyklusTag} kommt dazu.`);
  return { titel, text: teile.join(" ") };
}
