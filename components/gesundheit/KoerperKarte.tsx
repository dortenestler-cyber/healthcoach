"use client";

import Link from "next/link";
import { SPOTS } from "@/lib/health";
import Icon from "@/components/ui/Icon";

// Körperkarte: Figur mit den Stellen, an denen gerade etwas ist (aktive Verletzung oder Beschwerde).
// Die Übersicht blendet sie nur ein, wenn es mindestens eine Stelle gibt.
export type Stelle = { spot: string; text: string; href: string };

export default function KoerperKarte({ stellen }: { stellen: Stelle[] }) {
  if (!stellen.length) return null;
  const aktiv = new Set(stellen.map((s) => s.spot));
  return (
    <section className="card" aria-label="Stellen am Körper">
      <div className="koerper-karte">
        <div className="body-map">
          <svg width="200" height="250" viewBox="0 0 200 250" aria-hidden="true" className="body-figure">
            <circle cx="100" cy="24" r="15" strokeWidth="6" />
            <path d="M74 54h52l-6 74H80z" strokeWidth="6" />
            <path d="M70 56L52 98L44 140M130 56L148 98L156 140M88 136L84 190L82 236M112 136L116 190L118 236" />
          </svg>
          {[...aktiv].map((k) => {
            const s = SPOTS[k];
            const st = stellen.find((x) => x.spot === k);
            if (!s || !st) return null;
            return (
              <Link key={k} href={st.href} aria-label={s.label} className="spot spot-link" data-active="true" style={{ left: s.x, top: s.y }} />
            );
          })}
        </div>
      </div>
      <div className="factor-table tone-neutral">
        {stellen.map((s) => (
          <Link key={s.spot + s.text} href={s.href} className="factor-line">
            <span className="factor-name">{SPOTS[s.spot]?.label ?? s.spot}</span>
            <span className="factor-word">{s.text}</span>
            <span className="factor-value" aria-hidden="true"><Icon name="weiter" size={18} /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
