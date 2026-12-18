"use client";

import { detailBlaetter } from "@/lib/detailBlaetter";
import type { Data } from "@/lib/insights";

// Kopf der Readiness (Vorlage „Readiness darstellen“, Variante B): große Zahl mit Wort, darunter der Tag auf einer Skala 0 bis 10
// gegen den eigenen Bereich der letzten 30 Tage (Mitte, 15. bis 85. Prozent). Ohne 7 Werte steht nur die Skala mit Marke.
const de1 = (v: number) => v.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const quant = (s: number[], q: number) => {
  const i = (s.length - 1) * q;
  const lo = Math.floor(i);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo);
};

export function ReadinessSkala({ day, data, value, titel = true }: { day: string; data: Data; value: number; titel?: boolean }) {
  const past = detailBlaetter("readiness", day, data)
    .filter((b) => b.day < day && b.v !== null)
    .slice(-30)
    .map((b) => (b.v as number) * 10)
    .sort((a, b) => a - b);
  const range = past.length >= 7 ? { lo: quant(past, 0.15), hi: quant(past, 0.85), mid: quant(past, 0.5) } : null;
  const pct = (v: number) => `${Math.max(0, Math.min(100, v * 10))}%`;
  return (
    <div className="rd-bereich cb-recovery">
      {titel && <span className="eyebrow">{range ? "Heute gegen deine letzten 30 Tage" : "Heute auf der Skala"}</span>}
      <div className="rd-skala" aria-hidden="true">
        {range && <i className="rd-band" style={{ left: pct(range.lo), width: `${(range.hi - range.lo) * 10}%` }} />}
        <i className="rd-marke" style={{ left: pct(value) }} />
      </div>
      <div className="rd-achse">
        <span>0</span>
        {range && <span>Deine Mitte {de1(range.mid)} · Bereich {de1(range.lo)}–{de1(range.hi)}</span>}
        <span>10</span>
      </div>
    </div>
  );
}

export default function ReadinessKopf({ day, data, value, missing, caption }: { day: string; data: Data; value: number; missing: boolean; caption: string }) {
  const center = missing ? "–" : de1(value);
  return (
    <div className="detail-hero">
      <div className="wert-kopf cb-recovery" role="group" aria-label={missing ? "Readiness: Daten fehlen" : `Readiness ${center} von 10, ${caption}`}>
        <b className="wert-kopf-zahl">{center}</b>
        <span className="wert-kopf-wort">{caption}</span>
      </div>
      {!missing && (
        <section className="card">
          <ReadinessSkala day={day} data={data} value={value} />
        </section>
      )}
    </div>
  );
}
