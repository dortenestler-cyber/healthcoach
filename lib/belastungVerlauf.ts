// Belastung über den Tag: wie der Wert von Stunde zu Stunde auf den heutigen Stand gewachsen ist.
// Training wird auf die Zeit der Einheiten verteilt, Alltag nach den Schritten je Stunde (ohne Schritte gleichmäßig bis jetzt).
// Die Summe stimmt immer mit dem Tageswert aus dayLoad überein; die Form dazwischen ist eine Schätzung.
import type { Activity } from "@/lib/garmin";
import { loadToPct } from "@/lib/alltagslast";
import { actLoad, type DayLoad } from "@/lib/insights";

function spread(bins: number[], from: number, to: number, value: number) {
  if (!(value > 0)) return;
  if (!(to > from)) to = from + 1;
  const per = value / (to - from);
  for (let h = Math.floor(from / 60); h < 24 && h * 60 < to; h++) {
    const a = Math.max(from, h * 60);
    const b = Math.min(to, (h + 1) * 60);
    if (b > a) bins[h] += per * (b - a);
  }
}

// Stand in Prozent am Ende jeder Stunde 0 bis letzteStunde (letzteStunde: bei heute die laufende Stunde, sonst 23)
export function belastungVerlauf(day: string, dl: DayLoad, acts: Activity[], steps: (number | null)[], letzteStunde: number): number[] {
  const bis = Math.max(0, Math.min(23, letzteStunde));
  const train = Array<number>(24).fill(0);
  let summe = 0;
  for (const a of acts) {
    if ((a.start_local ?? "").slice(0, 10) !== day) continue;
    const t = (a.start_local ?? "").slice(11, 16);
    const von = Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const l = actLoad(a);
    summe += l;
    spread(train, von, von + (a.duration_s ?? 0) / 60, l);
  }
  const faktor = summe > 0 ? dl.training / summe : 0;
  const t2 = train.map((v) => v * faktor);
  if (summe <= 0 && dl.training > 0) spread(t2, 0, (bis + 1) * 60, dl.training);
  const alltag = Array<number>(24).fill(0);
  const sSum = steps.slice(0, bis + 1).reduce<number>((s, v) => s + (v ?? 0), 0);
  if (dl.alltag > 0) {
    if (sSum > 0) steps.slice(0, bis + 1).forEach((v, h) => (alltag[h] = ((v ?? 0) / sSum) * dl.alltag));
    else spread(alltag, 0, (bis + 1) * 60, dl.alltag);
  }
  const out: number[] = [];
  let cum = 0;
  for (let h = 0; h <= bis; h++) {
    cum += t2[h] + alltag[h];
    out.push(Math.round(loadToPct(cum) * 10) / 10);
  }
  // Rundungsfehler ausgleichen: Ende gleich Tageswert
  if (out.length) out[out.length - 1] = dl.pct;
  return out;
}
