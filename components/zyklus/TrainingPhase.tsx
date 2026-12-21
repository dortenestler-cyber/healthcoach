"use client";

import { cycleToday, PHASES } from "@/lib/cycle";
import type { Data } from "@/lib/insights";
import { isoDay } from "@/lib/dates";
import { useFeatures } from "@/lib/prefs";
import { wochenBelastung } from "@/lib/zyklusBelastung";

const WORT = { menstruation: "der Menstruation", follikel: "der Follikelphase", eisprung: "der Eisprungphase", luteal: "der Lutealphase" } as const;

// Training nach Mockup „zyklus-fokus“: Vorschlag zur Phase und Belastung der Woche gegen das Übliche der Phase.
export default function TrainingPhase({ data }: { data: Data | null }) {
  const feat = useFeatures();
  if (!feat.zyklus || !data) return null;
  const day = isoDay();
  const c = cycleToday(day, data.diary);
  const w = wochenBelastung(day, data);
  return (
    <>
      {c.phase && (
        <section className="explain" data-tone="cycle" aria-label="Vorschlag zur Phase">
          <span className="eyebrow kicker-zyklus">Vorschlag zur Phase</span>
          <p className="explain-text">{PHASES[c.phase].suggestion}. Anstrengung {PHASES[c.phase].rpe}.</p>
        </section>
      )}
      <section className="card" aria-label="Belastung der Woche">
        <span className="eyebrow">Belastung der Woche</span>
        <div className="kachel-balken" aria-hidden="true"><i style={{ width: `${Math.min(100, w.pct)}%` }} /></div>
        <p className="meta">{w.pct} %{w.usual && w.phase ? ` · in ${WORT[w.phase]} üblich ${w.usual.lo}–${w.usual.hi} %` : ""}</p>
      </section>
    </>
  );
}
