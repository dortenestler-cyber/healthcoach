"use client";

import { useEffect, useState } from "react";
import { cycleToday } from "@/lib/cycle";
import { loadInsightData, peekInsightData } from "@/lib/insightData";
import { symptomTage } from "@/lib/zyklusVergleich";
import { useFeatures } from "@/lib/prefs";
import { isoDay } from "@/lib/dates";

// Gesundheit nach Mockup „zyklus-fokus“: Symptome nach Zyklustag als Balken über den Zyklus. Ab zwei früheren Zyklen.
export default function SymptomKarte() {
  const feat = useFeatures();
  const [erg, setErg] = useState<{ tage: number[]; laenge: number } | null>(null);
  useEffect(() => {
    if (!feat.zyklus) return;
    let weg = false;
    const rechne = (d: NonNullable<ReturnType<typeof peekInsightData>>) => {
      const c = cycleToday(isoDay(), d.diary);
      if (!weg) setErg({ tage: symptomTage(d.diary, isoDay(), c.length), laenge: c.length });
    };
    const p = peekInsightData();
    if (p) rechne(p);
    loadInsightData().then((d) => d && rechne(d)).catch(() => {});
    return () => {
      weg = true;
    };
  }, [feat.zyklus]);
  if (!feat.zyklus || !erg || erg.tage.length === 0) return null;
  const von = erg.tage[0];
  const bis = erg.tage[erg.tage.length - 1];
  return (
    <section className="card" aria-label="Symptome nach Zyklustag">
      <span className="eyebrow">Symptome nach Zyklustag</span>
      <div className="symptom-balken" aria-hidden="true">
        <i style={{ left: `${((von - 1) / erg.laenge) * 100}%`, width: `${((bis - von + 1) / erg.laenge) * 100}%` }} />
      </div>
      <p className="meta">Symptome häufen sich ab Tag {von}{bis > von ? `, bis Tag ${bis}` : ""}</p>
    </section>
  );
}
