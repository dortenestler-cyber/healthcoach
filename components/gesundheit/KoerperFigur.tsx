"use client";

import { useState } from "react";
import Link from "next/link";
import { SPOTS } from "@/lib/health";

// Weibliche Silhouette mit Tippflächen. Vorder- und Rückansicht, Umschalter oben.
export type Punkt = { key: string; aktiv?: boolean; gewaehlt?: boolean; href?: string; onClick?: () => void };

const NUR_HINTEN = new Set(["ruecken"]);

function Halb() {
  return (
    <g>
      <path d="M99.6 37H107V46C113 49 122 50 127 54C130 57 130 63 128 70C126 78 119 86 116 96C114 108 126 118 127 130C127.5 146 124 160 121.5 176C120.5 186 120 194 121 203C122 214 118 222 115 232L117 241C117 245 109 247 105 246L103.8 236C103.5 222 104 208 103 196C102 178 101.5 160 100.5 149H99.6Z" />
      <path d="M127 58C134 62 137 80 139 98" fill="none" stroke="url(#kf-fill)" strokeWidth="12" strokeLinecap="round" />
      <path d="M139 98C141 112 145 126 148 138" fill="none" stroke="url(#kf-fill)" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="149.5" cy="146" rx="5" ry="8" transform="rotate(-8 149.5 146)" />
    </g>
  );
}

export default function KoerperFigur({ punkte, start }: { punkte: Punkt[]; start?: "vorn" | "hinten" }) {
  const nurRuecken = punkte.length > 0 && punkte.every((p) => p.aktiv && NUR_HINTEN.has(p.key));
  const [ansicht, setAnsicht] = useState<"vorn" | "hinten">(start ?? (nurRuecken ? "hinten" : "vorn"));
  const hinten = ansicht === "hinten";
  return (
    <div className="koerper-figur">
      <div className="koerper-umschalter" role="group" aria-label="Ansicht">
        {(["vorn", "hinten"] as const).map((a) => (
          <button key={a} type="button" aria-pressed={ansicht === a} data-on={ansicht === a} onClick={() => setAnsicht(a)}>
            {a === "vorn" ? "Vorne" : "Hinten"}
          </button>
        ))}
      </div>
      <div className="body-map">
        <svg width="200" height="250" viewBox="0 0 200 250" aria-hidden="true" className="body-figure">
          <defs>
            <linearGradient id="kf-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--figur-1)" />
              <stop offset=".55" stopColor="var(--figur-2)" />
              <stop offset="1" stopColor="var(--figur-3)" />
            </linearGradient>
            <radialGradient id="kf-glow" cx=".5" cy=".45" r=".6">
              <stop offset="0" stopColor="var(--training)" stopOpacity=".16" />
              <stop offset="1" stopColor="var(--training)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="100" cy="140" rx="84" ry="108" fill="url(#kf-glow)" stroke="none" />
          <g fill="url(#kf-fill)" stroke="var(--figur-rand)" strokeWidth="1" strokeLinejoin="round">
            <path d="M95 31C95 36 94 38 92 41L108 41C106 38 105 36 105 31Z" />
            <Halb />
            <g transform="translate(200 0) scale(-1 1)"><Halb /></g>
            <ellipse cx="100" cy="23" rx="12.5" ry="15" />
            <circle cx="100" cy="5" r="6" fill="var(--figur-haar)" stroke="none" />
            <path
              d={hinten ? "M86 25C84 8 93 6 100 6C108 6 116 9 114 25C113 33 108 37 100 38C92 37 87 33 86 25Z" : "M87 24C84 9 93 6 100 6C108 6 116 10 113 24C112 17 106 13 100 13C94 13 88 17 87 24Z"}
              fill="var(--figur-haar)"
              stroke="none"
            />
          </g>
          {hinten && <path d="M100 41C99 70 101 100 100 124" stroke="var(--figur-rand)" strokeWidth="1.2" fill="none" />}
        </svg>
        {punkte.map((p) => {
          const s = SPOTS[p.key];
          if (!s) return null;
          if (NUR_HINTEN.has(p.key) !== hinten && NUR_HINTEN.has(p.key)) return null;
          const props = { "aria-label": s.label, className: "spot", "data-active": !!p.aktiv, "data-selected": !!p.gewaehlt, style: { left: s.x, top: s.y } };
          return p.href ? (
            <Link key={p.key} href={p.href} {...props}><i /></Link>
          ) : (
            <button key={p.key} type="button" onClick={p.onClick} {...props}><i /></button>
          );
        })}
      </div>
    </div>
  );
}
