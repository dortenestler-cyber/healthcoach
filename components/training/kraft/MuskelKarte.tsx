"use client";

import { useState } from "react";
import { KARTE_HINTEN, KARTE_VORNE, muskelName } from "@/lib/muskeln";

// Körperkarte im Stil der weiblichen Silhouette (Gesundheit): Schiefergrau-Figur, beanspruchte Muskeln in Slate-Blau, heller = mehr.
type Form = [number, number, number, number]; // cx, cy, rx, ry der rechten Hälfte, die linke wird gespiegelt
export const VORNE: Record<string, Form> = { brust: [113, 66, 12, 8], schultern: [130, 62, 7, 8], bizeps: [138, 84, 4.5, 10], rumpf: [106, 102, 6, 16], quads: [113, 162, 10, 26], waden: [111, 214, 6, 15] };
export const HINTEN: Record<string, Form> = { nacken: [108, 52, 10, 6], ruecken: [113, 80, 12, 16], trizeps: [138, 84, 4.5, 10], gesaess: [113, 132, 12, 11], beinbeuger: [112, 168, 9, 24], waden: [111, 214, 6, 15] };

export function Halb() {
  return (
    <g>
      <path d="M99.6 37H107V46C113 49 122 50 127 54C130 57 130 63 128 70C126 78 119 86 116 96C114 108 126 118 127 130C127.5 146 124 160 121.5 176C120.5 186 120 194 121 203C122 214 118 222 115 232L117 241C117 245 109 247 105 246L103.8 236C103.5 222 104 208 103 196C102 178 101.5 160 100.5 149H99.6Z" />
      <path d="M127 58C134 62 137 80 139 98" fill="none" stroke="url(#mk-fill)" strokeWidth="12" strokeLinecap="round" />
      <path d="M139 98C141 112 145 126 148 138" fill="none" stroke="url(#mk-fill)" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="149.5" cy="146" rx="5" ry="8" transform="rotate(-8 149.5 146)" />
    </g>
  );
}

export type Zeile = { key: string; stufe: number; text: string };

export default function MuskelKarte({ stufen, zeilen, titel, kopf }: { stufen: Record<string, number>; zeilen: Zeile[]; titel: string; kopf: string }) {
  const [hinten, setHinten] = useState(false);
  const formen = hinten ? HINTEN : VORNE;
  const keys = hinten ? KARTE_HINTEN : KARTE_VORNE;
  return (
    <section className="card">
      <span className="eyebrow">{kopf}</span>
      <h3 className="card-title-lg unit-sentence">{titel}</h3>
      <div className="koerper-figur">
        <div className="koerper-umschalter" role="group" aria-label="Ansicht">
          {[false, true].map((h) => (
            <button key={String(h)} type="button" aria-pressed={hinten === h} data-on={hinten === h} onClick={() => setHinten(h)}>{h ? "Hinten" : "Vorne"}</button>
          ))}
        </div>
        <div className="body-map">
          <svg width="200" height="250" viewBox="0 0 200 250" role="img" aria-label="Beanspruchte Muskelgruppen" className="body-figure">
            <defs>
              <linearGradient id="mk-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--figur-1)" /><stop offset=".55" stopColor="var(--figur-2)" /><stop offset="1" stopColor="var(--figur-3)" />
              </linearGradient>
              <radialGradient id="mk-glow" cx=".5" cy=".45" r=".6">
                <stop offset="0" stopColor="var(--training)" stopOpacity=".14" /><stop offset="1" stopColor="var(--training)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="100" cy="140" rx="84" ry="108" fill="url(#mk-glow)" />
            <g fill="url(#mk-fill)" stroke="var(--figur-rand)" strokeWidth="1" strokeLinejoin="round">
              <path d="M95 31C95 36 94 38 92 41L108 41C106 38 105 36 105 31Z" />
              <Halb />
              <g transform="translate(200 0) scale(-1 1)"><Halb /></g>
              <ellipse cx="100" cy="23" rx="12.5" ry="15" />
              <circle cx="100" cy="5" r="6" fill="var(--figur-haar)" stroke="none" />
              <path d={hinten ? "M86 25C84 8 93 6 100 6C108 6 116 9 114 25C113 33 108 37 100 38C92 37 87 33 86 25Z" : "M87 24C84 9 93 6 100 6C108 6 116 10 113 24C112 17 106 13 100 13C94 13 88 17 87 24Z"} fill="var(--figur-haar)" stroke="none" />
            </g>
            {keys.map((k) => {
              const [cx, cy, rx, ry] = formen[k];
              const s = stufen[k] ?? 0;
              if (s <= 0) return null;
              const o = 0.18 + s * 0.72;
              return (
                <g key={k} fill="var(--training-fg)" fillOpacity={o} stroke="none">
                  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
                  <ellipse cx={200 - cx} cy={cy} rx={rx} ry={ry} />
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      {zeilen.map((z) => (
        <div key={z.key} className="muskel-zeile">
          <span>{muskelName(z.key)}</span>
          <div className="kraft-balken"><i style={{ width: `${Math.max(6, Math.round(z.stufe * 100))}%`, opacity: 0.4 + z.stufe * 0.6 }} /></div>
          <span className="meta">{z.text}</span>
        </div>
      ))}
    </section>
  );
}
