"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { loadHabits, DEFAULT_HABITS, type Habit } from "@/lib/habits";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { loadInsightData } from "@/lib/insightData";
import { MIN_NIGHTS, nightAfter, splitDays, type Compare } from "@/lib/habitStats";
import type { Data } from "@/lib/insights";
import Icon from "@/components/ui/Icon";

const TAGE = 90;
const de = (v: number) => Math.round(v).toLocaleString("de-DE");

type Karte = { key: string; titel: string; zeilen: { label: string; wert: string }[]; balken?: [number, number]; genug: boolean };

// Einblicke (Journal, Paket 3): je Gewohnheit der Vergleich mit und ohne gegen die Nacht danach, letzte 90 Tage.
// „Ohne“ sind Tage mit ausdrücklichem Nein; alte Tage ohne Antworten zählen im Übergang weiter (lib/habitStats).
function karte(data: Data, h: Habit, from: string): Karte | null {
  const { withD, withoutD } = splitDays(data.diary, h.key, from);
  if (withD.length === 0 && withoutD.length === 0) return null;
  const rows = nightAfter(data, h.key, from);
  const wahl = (k: string) => rows.find((r) => r.key === k)!;
  const gut = (c: Compare) => c.with !== null && c.without !== null;
  const schlaf = wahl("schlafwert");
  const hrv = wahl("hrv");
  const rel = (c: Compare) => (c.diff !== null && c.without ? Math.abs(c.diff / c.without) : 0);
  const row = gut(schlaf.c) && (!gut(hrv.c) || rel(schlaf.c) >= rel(hrv.c)) ? schlaf : gut(hrv.c) ? hrv : null;
  if (!row) {
    const n = Math.min(withD.length, withoutD.length);
    return { key: h.key, titel: h.label, zeilen: [{ label: "Noch zu wenig Tage", wert: `${Math.min(n, MIN_NIGHTS)} von ${MIN_NIGHTS}` }], genug: false };
  }
  const c = row.c;
  const mit = c.with as number;
  const ohne = c.without as number;
  const titel = row.key === "schlafwert" ? (Math.abs(mit - ohne) < 1 ? `${h.label} und Schlaf` : `Nach ${h.label} schläfst du ${mit > ohne ? "besser" : "schlechter"}`) : `${h.label} und HRV`;
  const f = (v: number) => (row.key === "schlafwert" ? `Schlaf ${de(v)}` : `HRV ${de(v)} ms`);
  const max = Math.max(mit, ohne) || 1;
  return {
    key: h.key,
    titel,
    zeilen: [
      { label: `Ohne ${h.label} (${c.nWithout} Tage)`, wert: f(ohne) },
      { label: `Mit ${h.label} (${c.nWith} Tage)`, wert: f(mit) },
    ],
    balken: [ohne / max, mit / max],
    genug: true,
  };
}

export default function EinblickeView() {
  const [data, setData] = useState<Data | null>(null);
  const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
  const [error, setError] = useState("");
  useEffect(() => {
    const sb = supabase();
    if (sb) loadHabits(sb).then(setHabits).catch(() => undefined);
    loadInsightData(TAGE).then(setData).catch((e) => setError("Daten konnten nicht geladen werden: " + (e instanceof Error ? e.message : String(e))));
  }, []);
  const from = isoDay(daysAgo(TAGE - 1));
  const karten = useMemo(() => {
    if (!data) return [];
    const k = habits.map((h) => karte(data, h, from)).filter((x): x is Karte => !!x);
    return [...k.filter((x) => x.genug), ...k.filter((x) => !x.genug)];
  }, [data, habits, from]);
  const eingetragen = data ? data.diary.filter((d) => !d.garminOnly && d.day >= from).length : 0;

  return (
    <>
      <header className="jr-kopf">
        <Link href="/tagebuch" className="jr-zurueck"><Icon name="zurueck" size={18} />Journal</Link>
        <h1 className="page-title">Einblicke</h1>
        {data && <p className="jr-satz">Letzte {TAGE} Tage · {eingetragen} von {TAGE} Tagen eingetragen</p>}
      </header>
      {error && <p className="alert" role="alert">{error}</p>}
      {data && karten.length === 0 && <p className="meta">Noch keine Einträge zum Vergleichen.</p>}
      <div className="jr-einblicke">
        {karten.map((k) => (
          <section key={k.key} className="card jr-einblick">
            <h2 className="card-title-lg">{k.titel}</h2>
            {k.balken && (
              <div className="jr-balken" aria-hidden="true">
                <i className="jr-balken-ohne" style={{ height: Math.round(k.balken[0] * 68) }} />
                <i className="jr-balken-mit" style={{ height: Math.round(k.balken[1] * 68) }} />
              </div>
            )}
            <dl className="jr-vergleich">
              {k.zeilen.map((z) => (
                <div key={z.label}><dt>{z.label}</dt><dd>{z.wert}</dd></div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}
