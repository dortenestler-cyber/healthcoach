"use client";

import Link from "next/link";
import { SPOTS } from "@/lib/health";
import KoerperFigur from "@/components/gesundheit/KoerperFigur";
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
        <KoerperFigur punkte={[...aktiv].map((k) => ({ key: k, aktiv: true, href: stellen.find((x) => x.spot === k)?.href }))} />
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
