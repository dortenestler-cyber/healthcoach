"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cycleToday, type CycleToday } from "@/lib/cycle";
import { loadInsightData, peekInsightData } from "@/lib/insightData";
import { phase4Of } from "@/components/zyklus/CycleRing";
import { useFeatures } from "@/lib/prefs";
import { isoDay } from "@/lib/dates";

const WORT = { menstruation: "Menstruation", follikel: "Follikelphase", eisprung: "Eisprung", luteal: "Lutealphase" } as const;

// Schmales Band mit Zyklustag und Phase, auf Training und Gesundheit (Konzept Zyklus-Fokus).
export default function PhasenBand() {
  const feat = useFeatures();
  const [c, setC] = useState<CycleToday | null>(() => {
    const d = peekInsightData();
    return d ? cycleToday(isoDay(), d.diary) : null;
  });
  useEffect(() => {
    if (!feat.zyklus) return;
    let weg = false;
    loadInsightData().then((d) => {
      if (d && !weg) setC(cycleToday(isoDay(), d.diary));
    }).catch(() => {});
    return () => {
      weg = true;
    };
  }, [feat.zyklus]);
  if (!feat.zyklus || !c || c.cycleDay === null) return null;
  const p = phase4Of(c.phase);
  return (
    <Link href="/" className="phasenband" aria-label={`Zyklustag ${c.cycleDay}${p ? ", " + WORT[p] : ""}. Zum Zyklus`}>
      <i aria-hidden="true" />
      Tag {c.cycleDay}{p ? ` · ${WORT[p]}` : ""}
    </Link>
  );
}
