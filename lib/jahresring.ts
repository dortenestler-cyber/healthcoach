import { computeTarget, periodStarts, type Data } from "@/lib/insights";
import { readinessFrom } from "@/lib/cycle";

// Jahresring-Poster: ein Ring je Zyklus (ältester innen), ein Feld je Zyklustag mit der Readiness dieses Tages.
export type RingTag = { n: number; iso: string; wert: number | null; blut: boolean };
export type Ring = { start: string; laenge: number; tage: RingTag[]; offen: boolean };

const add = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const diff = (a: string, b: string) => Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 864e5);

// Bis zu `max` Zyklen: abgeschlossene mit plausibler Länge (15–60 Tage) plus der laufende, wenn er begonnen hat.
export function baueRinge(data: Data, heute: string, max = 13): Ring[] {
  const starts = periodStarts(data.diary).filter((s) => s <= heute);
  const ringe: Ring[] = [];
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    const naechster = starts[i + 1];
    const laenge = naechster ? diff(start, naechster) : Math.min(45, diff(start, heute) + 1);
    if (naechster && (laenge < 15 || laenge > 60)) continue;
    if (!naechster && laenge < 3) continue;
    const tage: RingTag[] = Array.from({ length: laenge }, (_, k) => {
      const iso = add(start, k);
      let wert: number | null = null;
      if (iso <= heute) {
        const t = computeTarget(iso, data);
        const r = readinessFrom(t);
        wert = t.pause || r.missing ? null : r.value;
      }
      return { n: k + 1, iso, wert, blut: data.diary.some((d) => d.day === iso && d.bleeding > 0) };
    });
    ringe.push({ start, laenge, tage, offen: !naechster });
  }
  return ringe.slice(-max);
}

// Zyklustag (1–28), an dem die Readiness über alle Ringe im Schnitt am höchsten war; braucht mindestens 3 Zyklen mit Wert
export function besterTag(ringe: Ring[]): number | null {
  const summe = new Map<number, { s: number; c: number }>();
  for (const r of ringe)
    for (const t of r.tage) {
      if (t.wert === null || t.n > 35) continue;
      const e = summe.get(t.n) ?? { s: 0, c: 0 };
      e.s += t.wert;
      e.c += 1;
      summe.set(t.n, e);
    }
  let best: number | null = null;
  let bestWert = -1;
  for (const [n, e] of summe) {
    if (e.c < 3) continue;
    const m = e.s / e.c;
    if (m > bestWert) {
      bestWert = m;
      best = n;
    }
  }
  return best;
}
