"use client";

import Link from "next/link";
import type { DayRule } from "@/lib/cycle";
import { detailBlaetter } from "@/lib/detailBlaetter";
import type { Data } from "@/lib/insights";
import type { DetailKey } from "@/lib/heuteDetails";
import { ReadinessSkala } from "@/components/heute/ReadinessKopf";
import { ringItems, type RingItem } from "@/components/heute/ringItems";

// Heute als Karten (Vorlage „Statt Rosette“, Variante B): Readiness groß mit Wochenlinie, darunter je Wert eine Kachel mit Zahl, Wort und den letzten 7 Tagen.
// Die Intensität steht als Balken in einer eigenen Karte. Jede Karte öffnet ihre Detailseite.
const W = 120;
const H = 32;

function linie(k: string, day: string, data: Data) {
  if (k === "zyklus") return [];
  const werte = detailBlaetter(k as DetailKey, day, data)
    .filter((b) => b.day <= day)
    .slice(-7)
    .map((b) => b.v);
  return werte.some((v) => v !== null) ? werte : [];
}

function Linie({ werte, breite = W, hoehe = H }: { werte: (number | null)[]; breite?: number; hoehe?: number }) {
  const ok = werte.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  if (ok.length < 2) return null;
  const lo = Math.min(...ok.map((p) => p[1]));
  const hi = Math.max(...ok.map((p) => p[1]));
  const pts = ok.map(([i, v]) => `${((i / (werte.length - 1)) * breite).toFixed(1)},${(hoehe - 3 - (hi > lo ? ((v - lo) / (hi - lo)) * (hoehe - 8) : (hoehe - 8) / 2)).toFixed(1)}`);
  const last = pts[pts.length - 1].split(",");
  return (
    <svg className="kachel-linie" viewBox={`0 0 ${breite} ${hoehe}`} width={breite} height={hoehe} aria-hidden="true">
      <polyline points={pts.join(" ")} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="kachel-linie-pfad" />
      <circle cx={last[0]} cy={last[1]} r={2.6} className="kachel-linie-punkt" />
    </svg>
  );
}

export default function HeuteKacheln({ day, data, rule, nowMinute, showLoad, showGarmin, showCycle, nur }: { day: string; data: Data; rule: DayRule; nowMinute: number; showLoad: boolean; showGarmin: boolean; showCycle: boolean; nur?: string[] }) {
  const alle = ringItems(day, data, rule, nowMinute, { showLoad, showGarmin, showCycle });
  const items = nur ? alle.filter((i) => nur.includes(i.key)) : alle;
  const main = items.find((i) => i.key === "readiness");
  const intens = items.find((i) => i.key === "intensitaet");
  const rest = items.filter((i) => i.key !== "readiness" && i.key !== "intensitaet");
  const kachel = (it: RingItem) => (
    <Link key={it.key} href={it.href} className={"kachel cb-" + it.tone} aria-label={`${it.aria}. Details öffnen`}>
      <span className="kachel-name">{it.label}</span>
      <b className="kachel-zahl">{it.center}</b>
      <span className="kachel-wort">{it.word}</span>
      <Linie werte={linie(it.key, day, data)} />
    </Link>
  );
  return (
    <section className="kacheln" aria-label="Dein Tag">
      {main && (
        <Link href={main.href} className={"card kachel-haupt cb-" + main.tone} aria-label={`${main.aria}. Details öffnen`}>
          <span className="kachel-haupt-text">
            <span className="kachel-name">{main.label}</span>
            <b className="kachel-haupt-zahl">{main.center}</b>
            <span className="kachel-wort">{main.word}</span>
          </span>
          {main.center !== "–" && <ReadinessSkala day={day} data={data} value={main.value * 10} titel={false} />}
        </Link>
      )}
      {rest.length > 0 && <div className="kachel-raster">{rest.map(kachel)}</div>}
      {intens && (
        <Link href={intens.href} className={"card kachel-intens cb-" + intens.tone} aria-label={`${intens.aria}. Details öffnen`}>
          <span className="kachel-name">{intens.label} diese Woche</span>
          <span className="kachel-intens-zahl">
            <b>{intens.center}</b> <span>{intens.word}</span>
          </span>
          <span className="kachel-balken" aria-hidden="true">
            <i style={{ width: `${Math.round(Math.min(1, intens.value) * 100)}%` }} />
          </span>
        </Link>
      )}
    </section>
  );
}
