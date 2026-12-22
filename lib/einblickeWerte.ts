// Einblicke (Journal nach Bevel): Auswirkung je Gewohnheit oder Merkmal auf den Schlafwert und die Erholung (Readiness)
// in Prozent: Mittel mit minus Mittel ohne, geteilt durch Mittel ohne. Verhalten wirkt auf die Nacht danach, Körperzustände am selben Tag.

import { computeTarget, dayLoad, type Data } from "@/lib/insights";
import { readinessFrom } from "@/lib/cycle";
import { habitAnswer } from "@/lib/insights";
import { sleepScores } from "@/lib/schlaf";
import type { Habit } from "@/lib/habits";

export const MIN_TAGE = 5;
export const SCHRITTE_ZIEL = 7500;
export type Ziel = "erholung" | "schlaf";
export type Wirkung = { key: string; label: string; icon: string; prozent: number };

const add = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

function wirkung(mit: string[], ohne: string[], wert: (d: string) => number | null, versatz: number): number | null {
  const a = mit.map((d) => wert(add(d, versatz))).filter((x): x is number => x !== null);
  const b = ohne.map((d) => wert(add(d, versatz))).filter((x): x is number => x !== null);
  if (a.length < MIN_TAGE || b.length < MIN_TAGE) return null;
  const mb = mean(b);
  return mb > 0 ? ((mean(a) - mb) / mb) * 100 : null;
}

export function berechneWirkungen(data: Data, habits: Habit[], ziel: Ziel, from: string, heute: string): Wirkung[] {
  const ss = sleepScores(data);
  const cache = new Map<string, number | null>();
  const wert = (day: string): number | null => {
    if (ziel === "schlaf") return ss.get(day) ?? null;
    if (cache.has(day)) return cache.get(day) ?? null;
    let v: number | null = null;
    if (data.daily.some((d) => d.day === day)) {
      const t = computeTarget(day, data);
      const r = readinessFrom(t);
      v = t.pause || r.missing ? null : r.value;
    }
    cache.set(day, v);
    return v;
  };
  const dailyTage = data.daily.filter((d) => d.day >= from && d.day <= heute);
  const out: Wirkung[] = [];
  const push = (key: string, label: string, icon: string, mit: string[], ohne: string[], versatz: number) => {
    const p = wirkung(mit, ohne, wert, versatz);
    if (p !== null && Math.round(p) !== 0) out.push({ key, label, icon, prozent: p });
  };

  for (const h of habits.filter((x) => x.on)) {
    const rows = data.diary.filter((d) => d.day >= from && d.day < heute);
    push(h.key, h.label, h.key, rows.filter((d) => habitAnswer(d, h.key) === true).map((d) => d.day), rows.filter((d) => habitAnswer(d, h.key) === false).map((d) => d.day), 1);
  }

  const mitSchritten = dailyTage.filter((d) => d.day < heute && d.steps !== null);
  push("schritte", "7.500+ Schritte", "schritte", mitSchritten.filter((d) => (d.steps ?? 0) >= SCHRITTE_ZIEL).map((d) => d.day), mitSchritten.filter((d) => (d.steps ?? 0) < SCHRITTE_ZIEL).map((d) => d.day), 1);

  const ueber: string[] = [];
  const darunter: string[] = [];
  for (const d of dailyTage.filter((x) => x.day < heute)) {
    const t = computeTarget(d.day, data);
    if (t.pause) continue;
    (dayLoad(d.day, data.daily, data.acts).pct > t.hi ? ueber : darunter).push(d.day);
  }
  push("belastung", "Belastungsziel überschritten", "belastung", ueber, darunter, 1);

  const eintraege = data.diary.filter((d) => d.day >= from && d.day <= heute && !d.garminOnly);
  push("regel", "Regel", "tropfen", eintraege.filter((d) => d.bleeding > 0).map((d) => d.day), eintraege.filter((d) => d.bleeding === 0).map((d) => d.day), 0);
  push("eisprung", "Eisprung", "zyklus", eintraege.filter((d) => (d.ovulation?.length ?? 0) > 0).map((d) => d.day), eintraege.filter((d) => !(d.ovulation?.length ?? 0)).map((d) => d.day), 0);

  const beantwortet = data.diary.filter((d) => d.day >= from && d.day <= heute);
  push("pms", "Prämenstruelle Symptome", "pms", beantwortet.filter((d) => habitAnswer(d, "pms", true) === true).map((d) => d.day), beantwortet.filter((d) => habitAnswer(d, "pms", true) === false).map((d) => d.day), 0);

  return out.sort((a, b) => b.prozent - a.prozent);
}
