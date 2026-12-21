"use client";

import Link from "next/link";
import CycleRing, { phase4Of } from "@/components/zyklus/CycleRing";
import { nextPeriodWindow, nextStartEstimate, type DayRule } from "@/lib/cycle";
import type { Data } from "@/lib/insights";
import { shiftDay } from "@/lib/dates";

const daysBetween = (a: string, b: string) => Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 864e5);
import { gleicherZyklustag, symptomTage } from "@/lib/zyklusVergleich";
import { useFeatures } from "@/lib/prefs";
import { bereichWort } from "@/lib/einordnung";
import { positionIn } from "@/lib/baseline";
import { vitalRows } from "@/lib/today";
import { ringItems } from "@/components/heute/ringItems";
import type { MetricKey } from "@/lib/garmin";

// Zyklus als Start, nach Mockup „zyklus-fokus“: Ring mit vier inneren Bögen und Zyklustag in der Mitte,
// darunter die vier Werte als Reihe. Die Liste mit HRV, Ruhepuls und nächster Periode folgt in `ZyklusListe`.
export function ZyklusRing({ day, data, rule, nowMinute, showLoad, showGarmin }: { day: string; data: Data; rule: DayRule; nowMinute: number; showLoad: boolean; showGarmin: boolean }) {
  const c = rule.cycle;
  const feat = useFeatures();
  const start = c.cycleDay !== null ? shiftDay(day, -(c.cycleDay - 1)) : null;
  const sym = feat.perimenopause ? symptomTage(data.diary, day, c.length) : [];
  const symText = sym.length ? (sym[0] === sym[sym.length - 1] ? `Symptome meist an Tag ${sym[0]}` : `Symptome meist um Tag ${sym[0]}–${sym[sym.length - 1]}`) : null;
  const items = ringItems(day, data, rule, nowMinute, { showLoad, showGarmin, showCycle: true });
  const reihe = ["readiness", "schlaf", "belastung", "energie"].map((k) => items.find((i) => i.key === k)).filter((i) => !!i);
  const innen = reihe.map((i) => ({ wert: i!.value, klasse: "ring-in-" + i!.key }));
  return (
    <section className="zyklus-start" aria-label="Zyklus heute">
      <div className="zyklus-start-ring">
        <CycleRing gross cycleDay={c.cycleDay} length={c.length} phase={phase4Of(c.phase)} size={300} start={start} today={day} ovDay={c.ovDay} markiert={sym} innen={innen} />
      </div>
      {symText && <p className="zyklus-start-sym">{symText}</p>}
      <div className="werte-reihe">
        {reihe.map((i) => (
          <Link key={i!.key} href={i!.href} className="werte-kachel" data-ton={i!.tone} aria-label={`${i!.aria}. Details öffnen`}>
            <b>{i!.key === "schlaf" && i!.center !== "–" ? `${i!.center} %` : i!.center}</b>
            <small>{i!.label}</small>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ZyklusListe({ day, data, rule, showGarmin }: { day: string; data: Data; rule: DayRule; showGarmin: boolean }) {
  const tag = rule.cycle.cycleDay;
  const rows = showGarmin ? vitalRows(day, data).filter((r) => r.key === "hrv" || r.key === "ruhepuls") : [];
  const w = nextPeriodWindow(data.diary, day);
  let naechste: string | null = null;
  if (w && w.latest >= day) {
    const a = Math.max(0, daysBetween(day, w.earliest));
    const b = daysBetween(day, w.latest);
    naechste = a === b ? `in ${a} ${a === 1 ? "Tag" : "Tagen"}` : `in ${a}–${b} Tagen`;
  } else {
    const est = nextStartEstimate(day, data.diary);
    if (est) naechste = "etwa ab " + new Date(est + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  }
  return (
    <section className="card zeilen-karte" aria-label="Werte heute">
      {rows.map((r) => {
        const vgl = tag !== null && r.value !== null ? gleicherZyklustag(r.key as MetricKey, day, tag, data) : null;
        let pille: string | null = null;
        if (vgl && r.value !== null) {
          const breite = r.base.active ? r.base.active.hi - r.base.active.lo : 0;
          const d = r.value - vgl.mean;
          pille = breite > 0 && Math.abs(d) < breite * 0.25 ? `üblich für Tag ${tag}` : `${d > 0 ? "+" : "−"}${Math.abs(Math.round(d))} gegen Tag ${tag}`;
        } else if (r.value !== null && r.base.active) {
          const pos = positionIn(r.value, r.base.active);
          pille = pos === null ? null : bereichWort(pos);
        }
        return (
          <Link key={r.key} href={r.href ?? `/wert/${r.key}`} className="zeile">
            <span>{r.key === "hrv" ? "HRV" : "Ruhepuls"}</span>
            <b>{r.value === null ? "–" : r.fmt(r.value)}{pille && <span className="pille-zyklus">{pille}</span>}</b>
          </Link>
        );
      })}
      {naechste && (
        <Link href="/zyklus" className="zeile">
          <span>Nächste Periode</span>
          <b>{naechste}</b>
        </Link>
      )}
    </section>
  );
}
