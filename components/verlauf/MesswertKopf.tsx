"use client";

import MiniRosette from "@/components/ui/MiniRosette";
import { metricBaseline, positionIn } from "@/lib/baseline";
import { bereichWort } from "@/lib/einordnung";
import { METRICS, type Daily, type MetricKey } from "@/lib/garmin";
import { shiftDay } from "@/lib/dates";
import type { Diary } from "@/lib/insights";
import type { Tone } from "@/components/charts/scale";

const TAGE = 28;

// Kopf der Messwert-Seiten (HRV, Ruhepuls …, Vorlage Detailseiten): Mini-Rosette mit dem letzten Wert und seiner Einordnung zum Bereich,
// ein Blatt je Tag der letzten 28 Tage (Länge und Helligkeit: wo der Wert zwischen kleinstem und größtem der letzten 90 Tage liegt).
export default function MesswertKopf({ metric, rows, diary, sick, today, tone }: { metric: MetricKey; rows: Daily[]; diary: Diary[]; sick: Set<string>; today: string; tone: Tone }) {
  const m = METRICS[metric];
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const val = (d: string) => {
    const r = byDay.get(d);
    return r ? m.value(r) : null;
  };
  const all = rows.filter((r) => r.day > shiftDay(today, -90)).map((r) => m.value(r)).filter((v): v is number => v !== null);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const norm = (v: number | null) => (v === null ? null : hi > lo ? 0.1 + 0.9 * ((v - lo) / (hi - lo)) : 0.6);
  const blaetter = Array.from({ length: TAGE }, (_, i) => {
    const d = shiftDay(today, i - (TAGE - 1));
    return { day: d, v: norm(val(d)) };
  });
  const last = [...blaetter].reverse().find((b) => b.v !== null);
  const lastDay = last?.day ?? today;
  const v = val(lastDay);
  const base = metricBaseline(metric, rows, { diary, sick }, today);
  const pos = v !== null && base.active ? positionIn(v, base.active) : null;
  const word = v === null ? "kein Wert" : pos === null ? "Bereich ab 14 Tagen" : bereichWort(pos);
  const ring = v === null ? 0 : norm(v) ?? 0;
  return (
    <div className="detail-hero">
      <MiniRosette tone={tone} blaetter={blaetter} gewaehlt={lastDay} value={ring} center={v === null ? "–" : m.fmt(v)} caption={word} label={`${m.label}: ${v === null ? "kein Wert" : m.fmt(v)}, ${word}`} />
    </div>
  );
}
