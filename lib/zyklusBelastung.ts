import { cycleToday } from "@/lib/cycle";
import { loadPercent, type Data } from "@/lib/insights";
import { shiftDay } from "@/lib/dates";
import { phase4Of, type Phase4 } from "@/components/zyklus/CycleRing";

// Belastung der Woche: Mittel der Tagesbelastung der letzten 7 Tage (in %), dazu der übliche Bereich
// (25. bis 75. Prozent) der Wochenmittel an Tagen derselben Phase in den letzten 150 Tagen. Bereich ab 10 Tagen.
export function wochenBelastung(day: string, data: Data): { pct: number; phase: Phase4 | null; usual: { lo: number; hi: number } | null } {
  const mittel = (bis: string) => {
    let s = 0;
    for (let i = 0; i < 7; i++) s += loadPercent(shiftDay(bis, -i), data.daily, data.acts);
    return s / 7;
  };
  const phase = phase4Of(cycleToday(day, data.diary).phase);
  let usual: { lo: number; hi: number } | null = null;
  if (phase) {
    const werte: number[] = [];
    for (let i = 7; i <= 150; i++) {
      const d = shiftDay(day, -i);
      if (phase4Of(cycleToday(d, data.diary).phase) === phase) werte.push(mittel(d));
    }
    if (werte.length >= 10) {
      werte.sort((a, b) => a - b);
      usual = { lo: Math.round(werte[Math.floor(werte.length * 0.25)]), hi: Math.round(werte[Math.floor(werte.length * 0.75)]) };
    }
  }
  return { pct: Math.round(mittel(day)), phase, usual };
}
