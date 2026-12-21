import { METRICS, type MetricKey } from "@/lib/garmin";
import { shiftDay as addDays } from "@/lib/dates";
import type { Data, Diary } from "@/lib/insights";
import { periodStarts } from "@/lib/insights";

// Derselbe Zyklustag in früheren Zyklen: Mittel der Werte an Tag n (±1) vor dem heutigen Zyklus.
// Ab zwei früheren Zyklen mit Wert, sonst null.
export function gleicherZyklustag(key: MetricKey, day: string, cycleDay: number, data: Data): { mean: number; n: number } | null {
  const starts = periodStarts(data.diary).filter((s) => s <= day);
  const heute = starts[starts.length - 1];
  if (!heute) return null;
  const werte: number[] = [];
  for (const s of starts) {
    if (s === heute) continue;
    const vals: number[] = [];
    for (let o = -1; o <= 1; o++) {
      const d = addDays(s, cycleDay - 1 + o);
      if (d >= heute) continue; // nicht in den heutigen Zyklus hineinlaufen
      const row = data.daily.find((r) => r.day === d);
      const v = row ? METRICS[key].value(row) : null;
      if (v !== null) vals.push(v);
    }
    if (vals.length) werte.push(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  if (werte.length < 2) return null;
  return { mean: werte.reduce((a, b) => a + b, 0) / werte.length, n: werte.length };
}

// Zyklustage (1-basiert), an denen in mindestens der Hälfte der früheren Zyklen (ab 2) Symptome von Stärke 2 oder mehr standen.
export function symptomTage(diary: Diary[], day: string, length: number): number[] {
  const starts = periodStarts(diary).filter((s) => s <= day);
  const zyklen = starts.slice(0, -1); // abgeschlossene Zyklen
  if (zyklen.length < 2) return [];
  const zaehler = new Map<number, number>();
  for (let i = 0; i < zyklen.length; i++) {
    const von = zyklen[i];
    const bis = starts[i + 1];
    const tage = new Set<number>();
    for (const e of diary) {
      if (e.day < von || e.day >= bis) continue;
      if (!Object.values(e.symptoms ?? {}).some((v) => v >= 2)) continue;
      tage.add(Math.round((new Date(e.day).getTime() - new Date(von).getTime()) / 864e5) + 1);
    }
    for (const t of tage) zaehler.set(t, (zaehler.get(t) ?? 0) + 1);
  }
  return [...zaehler].filter(([t, n]) => t <= length && n >= Math.max(2, zyklen.length / 2)).map(([t]) => t).sort((a, b) => a - b);
}
