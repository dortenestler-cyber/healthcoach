"use client";

import type { Tone } from "@/components/charts/scale";

export type Blatt = { day: string; v: number | null };

// Mini-Rosette der Detailseiten (Konzept Detailseiten): dünner Ring mit Zahl und Wort in der Mitte, drumherum ein Blatt je Tag
// der letzten Tage. Länge und Helligkeit sind der Wert des Tages (mehr ist heller), der gewählte Tag steht oben, Tage ohne Wert sind Punkte.
// Zahl und Wort stehen immer in der Mitte, die Farbe nie allein. Tippen auf ein Blatt wählt den Tag.
const SIZE = 280;
const C = SIZE / 2;
const R = 62; // Ring
const FUSS = R + 14;
const MAX = 46; // längstes Blatt
const pol = (rad: number, r: number) => [C + r * Math.cos(rad), C + r * Math.sin(rad)] as const;

export default function MiniRosette({ tone, blaetter, gewaehlt, value, center, caption, label, onPick }: { tone: Tone; blaetter: Blatt[]; gewaehlt: string; value: number; center: string; caption: string; label: string; onPick?: (day: string) => void }) {
  const n = blaetter.length;
  const idx = Math.max(0, blaetter.findIndex((b) => b.day === gewaehlt));
  const c = 2 * Math.PI * R;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg className={`mini-rosette cb-${tone}`} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={label}>
      <circle cx={C} cy={C} r={R} fill="none" strokeWidth={3} className="cb-ring-track" />
      {v > 0 && <circle cx={C} cy={C} r={R} fill="none" strokeWidth={3} strokeLinecap="round" className="cb-ring-value" strokeDasharray={`${v * c} ${c}`} transform={`rotate(-90 ${C} ${C})`} />}
      {blaetter.map((b, i) => {
        const rad = -Math.PI / 2 + ((i - idx) * 2 * Math.PI) / n;
        const aktiv = i === idx;
        const [x1, y1] = pol(rad, FUSS);
        if (b.v === null) {
          return <circle key={b.day} cx={x1} cy={y1} r={2} className="mini-rosette-punkt" />;
        }
        const [x2, y2] = pol(rad, FUSS + 8 + Math.max(0, Math.min(1, b.v)) * MAX);
        return (
          <g key={b.day} onClick={onPick ? () => onPick(b.day) : undefined} className={onPick ? "mini-rosette-blatt" : undefined}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} className="mini-rosette-linie" strokeWidth={aktiv ? 5 : 4} strokeLinecap="round" strokeOpacity={aktiv ? 1 : 0.28 + b.v * 0.55} />
          </g>
        );
      })}
      <text x={C} y={C + 6} textAnchor="middle" className="mini-rosette-zahl">
        {center}
      </text>
      <text x={C} y={C + 30} textAnchor="middle" className="cb-ring-caption">
        {caption}
      </text>
    </svg>
  );
}
