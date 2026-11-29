"use client";

import type { Data } from "@/lib/insights";
import { cardioFokus, fokusTage, OPTIMAL, FOKUS_NAMEN, FOKUS_REIHE, fokusSatz, type FokusArt } from "@/lib/cardioFokus";

const ZONE: Record<FokusArt, string> = { locker: "zone-bg-2", intensiv: "zone-bg-4", anaerob: "zone-bg-5" };
const FILL: Record<FokusArt, string> = { locker: "zone-fill-2", intensiv: "zone-fill-4", anaerob: "zone-fill-5" };
const kurz = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.`;

// Cardio-Fokus der letzten 4 Wochen: drei Balken mit Anteil und Last, Mangel markiert
export default function CardioFokusCard({ today, data }: { today: string; data: Data }) {
  const f = cardioFokus(today, data);
  const tage = fokusTage(today, data);
  const W = 280, H = 110, bw = W / tage.length;
  return (
    <section className="card">
      <span className="eyebrow">Cardio-Fokus · 4 Wochen</span>
      <p className="row-strong">{fokusSatz(f)}</p>
      {f.gesamt > 0 && (
        <ul className="fokus-list">
          {FOKUS_REIHE.map((k) => (
            <li key={k} className="fokus-row">
              <span className="fokus-label">
                {FOKUS_NAMEN[k]}
                {f.mangel.includes(k) ? " · Mangel" : f.schwerpunkt === k ? " · Schwerpunkt" : ""}
              </span>
              <span className="fokus-track" aria-hidden="true">
                <span className="fokus-opt" style={{ left: `${OPTIMAL[k][0] * 100}%`, width: `${(OPTIMAL[k][1] - OPTIMAL[k][0]) * 100}%` }} />
                <span className={`fokus-fill ${ZONE[k]}`} style={{ width: `${Math.round(f.anteil[k] * 100)}%` }} />
              </span>
              <span className="fokus-value">
                {Math.round(f.anteil[k] * 100)} % · {Math.round(f.last[k])}
              </span>
            </li>
          ))}
        </ul>
      )}
      {f.gesamt > 0 && <div className="fokus-legend"><span className="fokus-opt-key" />Optimaler Bereich</div>}
      {f.gesamt > 0 && (
        <>
          <span className="eyebrow">Belastung je Tag · 4 Wochen</span>
          <svg viewBox={`0 0 ${W} ${H + 14}`} className="fokus-days" role="img" aria-label={`Belastung je Tag nach Art, ${kurz(tage[0].day)} bis ${kurz(tage[tage.length - 1].day)}`}>
            {tage.map((t, i) => {
              let y = H;
              return (
                <g key={t.day}>
                  {FOKUS_REIHE.map((k) => {
                    const h = (t.teile[k] / 100) * H;
                    y -= h;
                    return h > 0 ? <rect key={k} className={FILL[k]} x={i * bw + 1} y={y} width={Math.max(bw - 2, 1)} height={h} rx={1.5} /> : null;
                  })}
                </g>
              );
            })}
            <line x1="0" x2={W} y1={H} y2={H} className="fokus-axis" />
            <text x="0" y={H + 11} className="fokus-tick">{kurz(tage[0].day)}</text>
            <text x={W} y={H + 11} textAnchor="end" className="fokus-tick">{kurz(tage[tage.length - 1].day)}</text>
          </svg>
          <div className="fokus-legend">
            {FOKUS_REIHE.map((k) => (
              <span key={k}><i className={`fokus-dot ${ZONE[k]}`} />{FOKUS_NAMEN[k]}</span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
