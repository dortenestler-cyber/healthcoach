import { readinessFrom } from "@/lib/cycle";
import { energyDay } from "@/lib/energie";
import { computeTarget, dayLoad, type Data } from "@/lib/insights";
import { sleepScore } from "@/lib/schlaf";
import { stressDay } from "@/lib/stress";
import { dayIntensity } from "@/lib/trainingLoad";
import { isoDay, shiftDay } from "@/lib/dates";
import type { Blatt } from "@/components/ui/MiniRosette";
import type { DetailKey } from "@/lib/heuteDetails";

export const BLATT_TAGE = 28;

// Wert eines Tages für die Blätter der Mini-Rosette, 0 bis 1 (mehr ist länger und heller), null ohne Wert
function wert(k: DetailKey, day: string, data: Data): number | null {
  switch (k) {
    case "schlaf": {
      const s = sleepScore(day, data).total;
      return s === null ? null : s / 100;
    }
    case "stress": {
      const s = stressDay(day, data.daily).value;
      return s === null ? null : s / 100;
    }
    case "readiness": {
      const t = computeTarget(day, data);
      const r = readinessFrom(t);
      return t.pause || r.missing ? null : r.value / 10;
    }
    case "belastung":
      return data.daily.some((d) => d.day === day) ? Math.min(1, dayLoad(day, data.daily, data.acts).pct / 100) : null;
    case "energie": {
      const c = data.daily.find((d) => d.day === day)?.bb_curve;
      const v = Array.isArray(c) ? c.filter((x): x is number => typeof x === "number") : [];
      return v.length ? Math.max(...v) / 100 : null;
    }
    case "intensitaet":
      return data.daily.some((d) => d.day === day) ? Math.min(1, dayIntensity(day, data) / 45) : null;
  }
}

export function detailBlaetter(k: DetailKey, day: string, data: Data): Blatt[] {
  const ende = day > isoDay() ? day : isoDay();
  const start = shiftDay(ende, -(BLATT_TAGE - 1));
  const von = day < start ? day : start;
  const n = Math.round((new Date(ende + "T12:00:00").getTime() - new Date(von + "T12:00:00").getTime()) / 864e5) + 1;
  return Array.from({ length: Math.min(n, BLATT_TAGE + 30) }, (_, i) => {
    const d = shiftDay(von, i);
    return { day: d, v: wert(k, d, data) };
  });
}
