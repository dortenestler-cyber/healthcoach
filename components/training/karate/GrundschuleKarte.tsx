"use client";

import Link from "next/link";
import { useMemo } from "react";
import Icon from "@/components/ui/Icon";
import { TECHNIKEN, waehleGrundschule } from "@/lib/karate/grundschule";
import { useGrundschule } from "@/lib/karate/uebung";
import TechnikFigur from "@/components/training/karate/TechnikFigur";

// Karte auf Training › Karate: Technikschule (Kihon) üben
export default function GrundschuleKarte() {
  const g = useGrundschule();
  const heute = useMemo(() => (g.fertig ? waehleGrundschule(g.ziel, g.stufe, g.zuletzt, g.verletzt) : []), [g.fertig, g.ziel, g.stufe, g.zuletzt, g.verletzt]);
  const sitzt = TECHNIKEN.filter((t) => g.stufe(t.key) === "sitzt").length;
  return (
    <section className="card gs-karte">
      <div className="card-row"><h2>Grundschule</h2><span className="meta">{sitzt} von {TECHNIKEN.length} sitzen</span></div>
      {heute.length > 0 && (
        <>
          <span className="meta">Heute: {heute.map((t) => t.name).join(", ")}</span>
          <div className="gs-streifen" aria-hidden="true">
            {heute.map((t) => <span key={t.key} className="gs-mini"><TechnikFigur pose={t.phasen[2]} fokus={t.fokus} /></span>)}
          </div>
        </>
      )}
      <Link href="/training/karate/ueben" className="btn btn-dark">Üben starten</Link>
      <Link href="/training/karate/grundschule" className="link-small">Alle {TECHNIKEN.length} Techniken <Icon name="weiter" size={14} /></Link>
    </section>
  );
}
