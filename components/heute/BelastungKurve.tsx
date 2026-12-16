"use client";

import { useEffect, useState } from "react";
import { belastungVerlauf } from "@/lib/belastungVerlauf";
import { dayLoad, type Data, type Target } from "@/lib/insights";
import { supabase } from "@/lib/supabase";
import { dayCurve, loadSnapshots } from "@/lib/tagesverlauf";

const W = 330;
const H = 150;
const PAD = 6;
const x = (h: number) => PAD + (h / 24) * (W - 2 * PAD);
const y = (pct: number) => H - PAD - (Math.min(100, Math.max(0, pct)) / 100) * (H - 2 * PAD);

// Belastung über den Tag als Kurve mit dem Zielband dahinter (Vorlage „Statt Rosette“, Variante C).
export default function BelastungKurve({ day, data, target: t, nowMinute }: { day: string; data: Data; target: Target; nowMinute: number }) {
  const [steps, setSteps] = useState<(number | null)[]>([]);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    let live = true;
    loadSnapshots(sb, day, day).then((snaps) => {
      if (live) setSteps(dayCurve(day, snaps, data.acts).steps);
    });
    return () => {
      live = false;
    };
  }, [day, data.acts]);

  const dl = dayLoad(day, data.daily, data.acts);
  const bis = Math.min(23, Math.floor(nowMinute / 60));
  const werte = belastungVerlauf(day, dl, data.acts, steps, bis);
  const punkte = [[0, 0], ...werte.map((v, h) => [h + 1, v] as [number, number])];
  const d = "M" + punkte.map(([h, v]) => `${x(h).toFixed(1)} ${y(v).toFixed(1)}`).join("L");
  const ende = punkte[punkte.length - 1];
  const band = t.pause ? null : { lo: t.lo, hi: t.hi };
  const erst = band ? werte.findIndex((v) => v > band.hi) : -1;
  const imZiel = band ? werte.findIndex((v) => v >= band.lo) : -1;
  const satz = !band
    ? "Heute ist Pause vorgesehen."
    : erst >= 0
      ? `Seit ${erst} Uhr über dem Ziel.`
      : imZiel >= 0
        ? `Seit ${imZiel} Uhr im Ziel.`
        : "Noch unter dem Ziel.";
  const aria = `Belastung über den Tag, jetzt ${dl.pct} Prozent${band ? `, Ziel ${band.lo} bis ${band.hi} Prozent` : ""}. ${satz}`;

  return (
    <section className="card">
      <span className="eyebrow">Belastung über den Tag</span>
      <h2>{satz}</h2>
      <svg className="belast-kurve cb-training" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        {band && <rect x={PAD} width={W - 2 * PAD} y={y(band.hi)} height={y(band.lo) - y(band.hi)} className="belast-ziel" />}
        {band && <text x={W - PAD} y={y(band.hi) - 4} textAnchor="end" className="belast-text">{`Ziel ${band.lo}–${band.hi} %`}</text>}
        <path d={d} fill="none" className="belast-linie" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(ende[0])} cy={y(ende[1])} r={4.5} className="belast-punkt" />
      </svg>
      <div className="belast-achse" aria-hidden="true">
        <span>0 Uhr</span>
        <span>6</span>
        <span>12</span>
        <span>18</span>
        <span>24</span>
      </div>
    </section>
  );
}
