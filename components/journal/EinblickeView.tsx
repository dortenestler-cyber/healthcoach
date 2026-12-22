"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { loadHabits, DEFAULT_HABITS, type Habit } from "@/lib/habits";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { loadInsightData } from "@/lib/insightData";
import type { Data } from "@/lib/insights";
import { berechneWirkungen, type Ziel } from "@/lib/einblickeWerte";
import Icon, { type IconName } from "@/components/ui/Icon";

const TAGE = 90;
const ICON: Record<string, IconName> = { sauna: "sun", alkohol: "wein", koffein_nach_14: "tasse", stress: "puls", sport: "kettlebell", wenig_trinken: "glas", schwitzen: "tropfen", krank: "warnung", pms: "zyklus", schritte: "puls", belastung: "ziel", regel: "tropfen", eisprung: "zyklus" };
const TITEL: Record<Ziel, string> = { erholung: "Erholungswert", schlaf: "Schlafwert" };
const SATZ: Record<Ziel, string> = {
  erholung: "Eine Analyse, wie sich dein tägliches Verhalten und deine Gewohnheiten auf deine Erholung auswirken.",
  schlaf: "Eine Analyse, wie sich dein tägliches Verhalten und deine Gewohnheiten auf deinen Schlaf auswirken.",
};

// Kopfbild je Reiter: eigene Motive in ähnlicher Stimmung (Nachthimmel mit Mond, Hügel im Abendlicht mit Gras)
function Kopfbild({ ziel }: { ziel: Ziel }) {
  return ziel === "schlaf" ? (
    <svg className="eb-bild" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="eb-nacht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10172a" /><stop offset="0.6" stopColor="#2a3a68" /><stop offset="1" stopColor="#4a5d92" /></linearGradient>
      </defs>
      <rect width="400" height="240" fill="url(#eb-nacht)" />
      {[[30, 30], [80, 70], [120, 20], [170, 55], [220, 25], [270, 80], [310, 35], [350, 60], [380, 25], [60, 110], [200, 100], [330, 120], [150, 130]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.6 : 1} fill="#e9eefc" opacity={0.5 + (i % 4) * 0.12} />
      ))}
      <path d="M262 88a30 30 0 1 0 28 40 24 24 0 0 1-28-40z" fill="#e8ecf8" />
    </svg>
  ) : (
    <svg className="eb-bild" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="eb-abend" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d94b0" /><stop offset="0.65" stopColor="#c8b3a6" /><stop offset="1" stopColor="#9a8f9c" /></linearGradient>
      </defs>
      <rect width="400" height="240" fill="url(#eb-abend)" />
      <path d="M0 170 L70 128 L130 150 L210 110 L300 160 L400 130 V240 H0z" fill="#58607f" opacity="0.8" />
      <path d="M0 200 L90 165 L180 190 L280 150 L400 195 V240 H0z" fill="#3b4566" />
      {[[330, 60, 12], [350, 90, 8], [372, 40, 10], [310, 110, 6]].map(([x, y, r], i) => (
        <path key={i} d={`M${x} 240 Q${x - 6} ${y + 70} ${x - r * 0.3} ${y} Q${x + r} ${y + 60} ${x + 2} 240z`} fill="#d9b9a0" opacity="0.75" />
      ))}
    </svg>
  );
}

export default function EinblickeView() {
  const [data, setData] = useState<Data | null>(null);
  const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
  const [error, setError] = useState("");
  const [ziel, setZiel] = useState<Ziel>("erholung");
  useEffect(() => {
    const sb = supabase();
    if (sb) loadHabits(sb).then(setHabits).catch(() => undefined);
    loadInsightData(TAGE).then(setData).catch((e) => setError("Daten konnten nicht geladen werden: " + (e instanceof Error ? e.message : String(e))));
  }, []);
  const from = isoDay(daysAgo(TAGE - 1));
  const heute = isoDay();
  const liste = useMemo(() => (data ? berechneWirkungen(data, habits, ziel, from, heute) : []), [data, habits, ziel, from, heute]);
  const eingetragen = data ? data.diary.filter((d) => !d.garminOnly && d.day >= from).length : 0;
  const vertrauen = eingetragen >= 60 ? "Hohes Vertrauen" : eingetragen >= 30 ? "Mittleres Vertrauen" : "Geringes Vertrauen";
  const max = Math.max(10, ...liste.map((w) => Math.abs(w.prozent)));

  return (
    <>
      <div className={`eb-kopf eb-${ziel}`}>
        <Kopfbild ziel={ziel} />
        <Link href="/tagebuch" className="jr-zurueck"><Icon name="zurueck" size={18} />Journal</Link>
        <div className="eb-text">
          <span className="eb-ueber"><Icon name="stern" size={18} />Einblicke</span>
          <h1 className="page-title">{TITEL[ziel]}</h1>
          <p>{SATZ[ziel]}</p>
        </div>
      </div>
      <div className="eb-reiter" role="group" aria-label="Wert wählen">
        {(["erholung", "schlaf"] as Ziel[]).map((z) => (
          <button key={z} type="button" aria-pressed={ziel === z} onClick={() => setZiel(z)}>{z === "erholung" ? "Erholung" : "Schlaf"}</button>
        ))}
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="eb-achse"><span className="eb-neg">Negativ</span><span>Auswirkung (%)</span><span className="eb-pos">Positiv</span></div>
      {data && liste.length === 0 && <p className="meta">Noch zu wenig Tage zum Vergleichen.</p>}
      <div className="eb-liste">
        {liste.map((w) => {
          const p = Math.round(w.prozent);
          const breite = Math.min(100, (Math.abs(w.prozent) / max) * 100);
          return (
            <section key={w.key} className="eb-zeile">
              <div className="eb-zeile-kopf">
                <Icon name={ICON[w.icon] ?? "stern"} size={22} />
                <h2>{w.label}</h2>
                <b className={p > 0 ? "eb-pos" : "eb-neg"}>{p > 0 ? "+" : "−"}{Math.abs(p)}%</b>
              </div>
              <div className="eb-balken" aria-hidden="true">
                <span className="eb-seite eb-links">{p < 0 && <i style={{ width: `${breite}%` }} />}</span>
                <span className={`eb-punkt ${p > 0 ? "eb-pos" : "eb-neg"}`} />
                <span className="eb-seite eb-rechts">{p > 0 && <i style={{ width: `${breite}%` }} />}</span>
              </div>
            </section>
          );
        })}
      </div>
      {data && (
        <div className="eb-vertrauen">
          <h2>{vertrauen}</h2>
          {eingetragen < 60 && <p>Trag weiter Einträge ein, damit der Vertrauenswert steigt.</p>}
        </div>
      )}
    </>
  );
}
