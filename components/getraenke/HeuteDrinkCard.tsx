"use client";

import Link from "next/link";
import DrinkGlass from "@/components/getraenke/DrinkGlass";
import DrinkQuick from "@/components/getraenke/DrinkQuick";
import { fmtAmount } from "@/lib/drinks";
import { useDrinks } from "@/lib/useDrinks";

// Getränke-Karte oben auf Heute: Stand, kleines Glas und dieselben Schnelltasten wie im Tab
export default function HeuteDrinkCard({ day }: { day: string }) {
  const d = useDrinks(day);
  return (
    <section className="card drink-card">
      <Link href="/getraenke" className="drink-card-top" aria-label="Getränke öffnen">
        <div className="stack">
          <span className="meta">Getränke</span>
          <span className="big-number">
            {fmtAmount(d.fluid)} <span className="unit">/ {fmtAmount(d.goal)} L</span>
          </span>
          <span className="meta">{d.pct} Prozent vom Tagesziel</span>
        </div>
        <DrinkGlass pct={d.pct} className="drink-glass-small" />
      </Link>
      <DrinkQuick drinks={d} compact />
      <Link href="/gesundheit?t=koerper&eintragen=gewicht" className="btn btn-soft btn-44 drink-weight-link">
        ＋ Gewicht eintragen
      </Link>
      {d.error && <p className="alert alert-inline">{d.error}</p>}
    </section>
  );
}
