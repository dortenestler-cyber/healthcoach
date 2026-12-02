import type { Tone } from "@/components/charts/scale";
import type { DayRule, Phase } from "@/lib/cycle";
import { energyDay } from "@/lib/energie";
import { zielWort } from "@/lib/einordnung";
import { dayLoad, loadLabel, ringSplit, type Data } from "@/lib/insights";
import { stressDay } from "@/lib/stress";
import { sleepScore } from "@/lib/schlaf";
import { weekIntensity, WHO_MINUTES } from "@/lib/trainingLoad";

const de1 = (v: number) => v.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export type RingItem = { key: string; href: string; label: string; tone: Tone; value: number; center: string; word: string; aria: string; split?: number | null; target?: { lo: number; hi: number } | null; main?: boolean };

// Kurzes Wort für die Zyklusphase im Ring
const PHASE_WORD: Record<Phase, string> = { menstruation: "Periode", follikel: "Follikel", eisprung: "Eisprung", "luteal-frueh": "Luteal früh", "luteal-spaet": "Luteal spät" };

// Die Werte der Ringe von Heute (gemeinsam für das Rondell und die Rosette)
export function ringItems(day: string, data: Data, rule: DayRule, nowMinute: number, o: { showLoad: boolean; showGarmin: boolean; showCycle: boolean }): RingItem[] {
  const { showLoad, showGarmin, showCycle } = o;
  const items: RingItem[] = [];
  const q = `?tag=${day}`;

  if (showCycle) {
    const c = rule.cycle;
    const word = c.cycleDay === null ? "kein Wert" : c.phase ? PHASE_WORD[c.phase] : "Phase offen";
    items.push({ key: "zyklus", href: "/zyklus", label: "Zyklus", tone: c.phase === "menstruation" ? "menses" : "cycle", value: c.cycleDay === null ? 0 : c.cycleDay / Math.max(c.length, c.cycleDay), center: c.cycleDay === null ? "–" : String(c.cycleDay), word, aria: c.cycleDay === null ? "Zyklus: noch kein Zyklustag" : `Zyklustag ${c.cycleDay} von etwa ${c.length}${c.phase ? `, ${word}` : ""}` });
  }

  if (showGarmin) {
    const e = energyDay(day, data.daily, data.acts, nowMinute);
    const last = [...e.today].reverse().find((v) => v !== null) ?? null;
    items.push({ key: "energie", href: `/wert/energie${q}`, label: "Energie", tone: "energy", value: (last ?? 0) / 100, center: last === null ? "–" : String(Math.round(last)), word: last === null ? "kein Wert" : "Body Battery", aria: last === null ? "Energie: noch kein Wert" : `Energie, Body Battery ${Math.round(last)} von 100` });
  }

  const sl = sleepScore(day, data);
  items.push({ key: "schlaf", href: `/wert/schlaf${q}`, label: "Schlaf", tone: "sleep", value: (sl.total ?? 0) / 100, center: sl.total === null ? "–" : String(sl.total), word: sl.word ?? "kein Wert", aria: sl.total === null ? "Schlaf: noch kein Wert für letzte Nacht" : `Schlaf ${sl.total} von 100, ${sl.word}` });

  const r = rule.readiness;
  const warn = rule.level === "warnzeichen";
  const none = !warn && r.missing;
  items.push({ key: "readiness", href: `/wert/readiness${q}`, label: "Readiness", tone: "recovery", value: warn || none ? 0 : r.value / 10, center: warn || none ? "–" : de1(r.value), word: warn ? "Hinweis" : r.label, aria: warn ? "Readiness: siehe Hinweis" : none ? "Readiness: Daten fehlen" : `Readiness ${de1(r.value)} von 10, ${r.label}`, main: true });

  if (showLoad) {
    const t = rule.target;
    const dl = dayLoad(day, data.daily, data.acts);
    const word = zielWort(dl.pct, t);
    items.push({ key: "belastung", href: `/wert/belastung${q}`, label: "Belastung", tone: "training", value: dl.pct / 100, split: ringSplit(dl), target: t.pause ? null : { lo: t.lo / 100, hi: t.hi / 100 }, center: loadLabel(dl), word, aria: `Belastung ${dl.pct} Prozent, ${word}${t.pause ? "" : `, Ziel ${t.lo} bis ${t.hi} Prozent`}` });
  }

  if (showGarmin) {
    const im = weekIntensity(day, data);
    items.push({ key: "intensitaet", href: `/wert/intensitaet${q}`, label: "Intensität", tone: "training", value: im / WHO_MINUTES, center: String(im), word: `von ${WHO_MINUTES} min`, aria: `Intensitätsminuten diese Woche ${im} von ${WHO_MINUTES}` });
  }

  if (showGarmin) {
    const s = stressDay(day, data.daily);
    items.push({ key: "stress", href: `/wert/stress${q}`, label: "Stress", tone: "stress", value: (s.value ?? 0) / 100, center: s.value === null ? "–" : String(s.value), word: s.word ?? "kein Wert", aria: s.value === null ? "Stress: noch kein Wert" : `Stress ${s.value} von 100, ${s.word}` });
  }

  return items;
}
