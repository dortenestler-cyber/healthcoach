"use client";

import { useChartWidth } from "@/components/charts/useChartWidth";
import type { Phase } from "@/lib/cycle";

// Zeitstrahl für Gesundheit › Überblick: oben das Zyklusband, darunter je eine Spur für Einnahmen, Beschwerden,
// Krank und verletzt und Gewicht. Alle Spuren teilen dieselbe Zeitachse, so fallen Zusammenhänge auf.
// Tippen auf einen Tag wählt ihn (Text dazu steht in der Karte). Spuren ohne Daten gibt die Übersicht gar nicht erst mit.

export type Spur =
  | { key: string; label: string; art: "punkte"; farbe: string; punkte: { day: string; voll: boolean }[] }
  | { key: string; label: string; art: "balken"; balken: { von: string; bis: string; farbe: string }[] }
  | { key: string; label: string; art: "linie"; farbe: string; werte: { day: string; wert: number }[] };

const LABEL = 84; // Breite der Beschriftung links
const SPUR_H = 34;
const BAND_H = 14;
const PHASE_FARBE: Record<Phase, string> = {
  menstruation: "var(--menses-fg)",
  follikel: "var(--cycle-fg)",
  eisprung: "var(--cycle-fg)",
  "luteal-frueh": "var(--cycle)",
  "luteal-spaet": "var(--cycle)",
};
const PHASE_WORT: Record<Phase, string> = { menstruation: "Blutung", follikel: "Follikel", eisprung: "Eisprung", "luteal-frueh": "Luteal", "luteal-spaet": "Luteal" };
const gruppe = (p: Phase) => (p === "luteal-frueh" || p === "luteal-spaet" ? "luteal" : p);

export default function Zeitstrahl({
  tage,
  phasen,
  spuren,
  gewaehlt,
  onWahl,
  beschreibung,
}: {
  tage: string[];
  phasen: (Phase | null)[] | null;
  spuren: Spur[];
  gewaehlt: string | null;
  onWahl: (day: string) => void;
  beschreibung: string;
}) {
  const { ref, w } = useChartWidth<SVGSVGElement>();
  const n = tage.length;
  const pw = Math.max(40, w - LABEL - 4);
  const dx = pw / n;
  const idx = new Map(tage.map((d, i) => [d, i]));
  const x = (i: number) => LABEL + i * dx;
  const mitte = (i: number) => x(i) + dx / 2;

  // Zyklusband als Abschnitte gleicher Phase
  const bandY = 0;
  let y = 0;
  const abschnitte: { von: number; bis: number; p: Phase }[] = [];
  if (phasen) {
    phasen.forEach((p, i) => {
      if (!p) return;
      const last = abschnitte[abschnitte.length - 1];
      if (last && last.bis === i && gruppe(last.p) === gruppe(p)) last.bis = i + 1;
      else abschnitte.push({ von: i, bis: i + 1, p });
    });
    y = BAND_H + 18;
  }
  const spurY0 = y;
  const hoehe = spurY0 + spuren.length * SPUR_H + 16;
  const r = Math.max(1.4, Math.min(4.2, dx * 0.4));
  const sel = gewaehlt ? idx.get(gewaehlt) : undefined;

  return (
    <svg ref={ref} width="100%" height={hoehe} className="zeitstrahl" role="img" aria-label={beschreibung}>
      {phasen && (
        <g>
          <text x={0} y={bandY + 11} className="zs-label">Zyklus</text>
          {abschnitte.map((a, k) => (
            <g key={k}>
              <rect x={x(a.von)} y={bandY} width={Math.max(1, (a.bis - a.von) * dx - 1)} height={BAND_H} rx={3} style={{ fill: PHASE_FARBE[a.p], opacity: a.p === "follikel" ? 0.55 : 0.85 }} />
              {(a.bis - a.von) * dx >= 46 && (
                <text x={x(a.von) + 2} y={bandY + BAND_H + 12} className="zs-phase">{PHASE_WORT[a.p]}</text>
              )}
            </g>
          ))}
        </g>
      )}
      {spuren.map((s, k) => {
        const cy = spurY0 + k * SPUR_H + SPUR_H / 2;
        return (
          <g key={s.key}>
            <text x={0} y={cy + 4} className="zs-label">{s.label}</text>
            <line x1={LABEL} x2={LABEL + pw} y1={cy} y2={cy} className="zs-linie" />
            {s.art === "punkte" &&
              s.punkte.map((p) => {
                const i = idx.get(p.day);
                if (i === undefined) return null;
                return <circle key={p.day} cx={mitte(i)} cy={cy} r={r} style={p.voll ? { fill: s.farbe, stroke: s.farbe } : { fill: "none", stroke: s.farbe }} strokeWidth={1.5} />;
              })}
            {s.art === "balken" &&
              s.balken.map((b, j) => {
                const a = Math.max(0, idx.get(b.von) ?? (b.von < tage[0] ? 0 : -1));
                const e = idx.get(b.bis) ?? (b.bis > tage[n - 1] ? n - 1 : -1);
                if (a < 0 || e < a) return null;
                return <rect key={j} x={x(a)} y={cy - 7} width={Math.max(6, (e - a + 1) * dx)} height={14} rx={7} style={{ fill: b.farbe, opacity: 0.9 }} />;
              })}
            {s.art === "linie" && s.werte.length > 1 && (() => {
              const lo = Math.min(...s.werte.map((v) => v.wert));
              const hi = Math.max(...s.werte.map((v) => v.wert));
              const sp = hi - lo || 1;
              const pts = s.werte
                .map((v) => [idx.get(v.day), v.wert] as const)
                .filter((v): v is readonly [number, number] => v[0] !== undefined)
                .map(([i, v]) => `${mitte(i)},${cy + 9 - ((v - lo) / sp) * 18}`)
                .join(" ");
              return <polyline points={pts} fill="none" style={{ stroke: s.farbe }} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />;
            })()}
          </g>
        );
      })}
      {sel !== undefined && <line x1={mitte(sel)} x2={mitte(sel)} y1={0} y2={hoehe - 16} className="zs-sel" />}
      {/* Tippflächen: je Tag eine Spalte */}
      {tage.map((d, i) => (
        <rect key={d} x={x(i)} y={0} width={dx} height={hoehe - 16} fill="transparent" onClick={() => onWahl(d)} />
      ))}
      <text x={LABEL} y={hoehe - 3} className="zs-phase">{kurz(tage[0])}</text>
      <text x={LABEL + pw} y={hoehe - 3} className="zs-phase" textAnchor="end">heute</text>
    </svg>
  );
}

const MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const kurz = (iso: string) => `${Number(iso.slice(8, 10))}. ${MONATE[Number(iso.slice(5, 7)) - 1]}`;
