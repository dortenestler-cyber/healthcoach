"use client";

import Link from "next/link";
import CycleRing, { phase4Of } from "@/components/zyklus/CycleRing";
import { nextPeriodText, PHASES, type DayRule } from "@/lib/cycle";
import type { Data } from "@/lib/insights";
import { shiftDay } from "@/lib/dates";

// Zyklus als Start: der Ring mit Phasen, Zyklustag in der Mitte, darunter ein Satz zur Phase und die nächste Periode.
export default function ZyklusStart({ day, data, rule }: { day: string; data: Data; rule: DayRule }) {
  const c = rule.cycle;
  const start = c.cycleDay !== null ? shiftDay(day, -(c.cycleDay - 1)) : null;
  const phase = phase4Of(c.phase);
  const naechste = nextPeriodText(day, data.diary);
  return (
    <section className="card zyklus-start" aria-label="Zyklus heute">
      <div className="zyklus-start-ring">
        <CycleRing cycleDay={c.cycleDay} length={c.length} phase={phase} size={260} start={start} today={day} ovDay={c.ovDay} />
      </div>
      {c.phase && <p className="zyklus-start-satz">In {PHASES[c.phase].inPhase}: {PHASES[c.phase].pattern}</p>}
      <div className="zyklus-start-fuss">
        {naechste && <span>{naechste}</span>}
        <Link href="/zyklus" className="zyklus-start-link">Zyklus im Detail ›</Link>
      </div>
    </section>
  );
}
