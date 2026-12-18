"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TwoCol from "@/components/ui/TwoCol";
import Link from "next/link";
import { DivergingBars } from "@/components/charts";
import { arcs4, phase4Of } from "@/components/zyklus/CycleRing";
import Rosette from "@/components/heute/Rosette";
import ChipWahl from "@/components/ui/ChipWahl";
import { ErfassenGruppe, ErfassenZeile } from "@/components/ui/Erfassen";
import ZyklusWoche from "@/components/zyklus/ZyklusWoche";
import { Details } from "@/components/ui/Pille";
import CycleDayChart from "@/components/zyklus/CycleDayChart";
import CycleHistory from "@/components/zyklus/CycleHistory";
import StimmungKarte from "@/components/zyklus/StimmungKarte";
import { cycleToday, dayRule, PHASES, windowText } from "@/lib/cycle";
import { METRICS, type MetricKey } from "@/lib/garmin";
import type { Data, Diary } from "@/lib/insights";
import { symptomHeat } from "@/lib/zyklusAuswertung";
import { MIN_EVENT_DAYS, muscleAnalysis, muscleByPhase, type MusterExtra } from "@/lib/muster";
import { byCycleDay, CYCLE_METRICS, effectsByPhase, MIN_DAYS, phaseProfile } from "@/lib/zyklusSeite";
import Icon from "@/components/ui/Icon";
import PeriodStartQuick from "@/components/zyklus/PeriodStartQuick";

const MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
const date = (iso: string) => `${Number(iso.slice(8, 10))}. ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const tone = (k: MetricKey) => (k === "schlaf" ? "sleep" : k === "bb" ? "training" : "recovery");
const ms = (v: number) => `${Math.round(v)} ms`;
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const isNew = (n: number) => n >= MIN_DAYS && n <= MIN_DAYS + 1; // Schwelle gerade erreicht

export type ZyklusAbschnitt = "werte" | "symptome" | "stimmung" | "gewohnheiten" | "perioden";
type Props = { today: string; data: Data; longDiary: Diary[]; flashes: string[]; showFlashes: boolean; extra?: MusterExtra | null; zeile?: React.ReactNode; onChanged?: () => void; zeigt?: (k: ZyklusAbschnitt) => boolean };

// Seite Zyklus: dein Zyklus im Mittelpunkt, Muster innerhalb des Zyklus. Ohne Netzwerk, die Daten kommen von ZyklusPage.
// Konzept Einfach, Paket 5: Monatskalender ersetzt durch den Wochenstreifen (Kalender › öffnet den zentralen Kalender),
// Abschnitte Werte · Symptome · Gewohnheiten · Perioden per Pillen ein- und ausblendbar (zeile, zeigt aus ZyklusPage).
export default function ZyklusView({ today, data, longDiary, flashes, showFlashes, extra, zeile, onChanged, zeigt = () => true }: Props) {
  const router = useRouter();
  const [metric, setMetric] = useState<MetricKey>("hrv");
  const ct = cycleToday(today, longDiary);
  const rule = ct.cycleDay !== null ? dayRule(today, { ...data, diary: longDiary }) : null;
  const phase = ct.phase ? PHASES[ct.phase] : null;
  const p4 = phase4Of(ct.phase);
  // Zeitraum der heutigen Phase (geschätzt)
  const span = (() => {
    if (ct.cycleDay === null || !p4) return null;
    const a = arcs4(ct.length).find((x) => x.phase === p4 && ct.cycleDay! >= x.from && ct.cycleDay! <= x.to);
    if (!a) return null;
    const to = ct.cycleDay > ct.length ? ct.cycleDay : a.to;
    return { from: addDays(today, a.from - ct.cycleDay), to: addDays(today, to - ct.cycleDay) };
  })();
  const profile = ct.phase ? phaseProfile(today, { ...data, diary: longDiary }, ct.phase) : [];
  const muscle = new Map<string, number>();
  for (const m of extra?.muscle ?? []) muscle.set(m.day, Math.max(muscle.get(m.day) ?? 0, m.intensity));
  const heat = symptomHeat(longDiary, muscle);
  // Periode fällig oder überfällig und heute noch keine Blutung eingetragen: direkt loggen
  const faellig = !!ct.window && ct.window.earliest <= today && !longDiary.some((e) => e.day === today && (e.bleeding ?? 0) > 0);
  // Absprung der Zeile: läuft die Periode (heute Blutung) → Tagebuch von heute (Stärke, Ende), sonst → Kalender mit Vorhersage
  const laeuft = longDiary.some((e) => e.day === today && (e.bleeding ?? 0) > 0);
  const ziel = laeuft ? "/tagebuch" : "/?kalender=1&von=zyklus";
  const col = ct.cycleDay !== null ? ct.cycleDay - 1 : null;
  const near = col === null ? [] : heat.rows
    .map((r) => ({ label: r.label, v: Math.max(...[col - 1, col, col + 1].map((i) => r.values[i] ?? 0)) }))
    .filter((r) => r.v >= 0.5)
    .sort((a, b) => b.v - a.v);
  const m = METRICS[metric];
  const bcd = byCycleDay(metric, today, { ...data, diary: longDiary });
  const effects = effectsByPhase({ ...data, diary: longDiary });
  const effectRows = effects.flatMap((e) => [
    { label: `${e.label}`, value: e.follikel, note: e.follikel === null ? `Follikel · ${e.nF} von ${MIN_DAYS} Nächten` : `Follikelphase · ${e.nF} Nächte mit`, isNew: isNew(e.nF) },
    { label: `${e.label}`, value: e.luteal, note: e.luteal === null ? `Luteal · ${e.nL} von ${MIN_DAYS} Nächten` : `Lutealphase · ${e.nL} Nächte mit`, isNew: isNew(e.nL) },
  ]).filter((r) => r.value !== null);
  const waiting = effects.filter((e) => e.follikel === null && e.luteal === null).map((e) => e.label);
  const lutStrongest = [...effects].filter((e) => e.luteal !== null).sort((a, b) => Math.abs(b.luteal as number) - Math.abs(a.luteal as number))[0];

  // Wadenzucken und -krämpfe je Phase; Muster ohne Zyklusbezug stehen unter Gesundheit › Körper
  const full = { ...data, diary: longDiary };
  const phaseRows = extra ? muscleByPhase(full, extra, today).filter((r) => r.days > 0) : [];
  const muscleTotal = muscle.size;
  const ma = extra && muscleTotal ? muscleAnalysis(full, extra, today) : null;
  const pct = (r: { days: number; events: number }) => Math.round((r.events / r.days) * 100);
  const peakPhase = [...phaseRows].sort((a, b) => b.events / b.days - a.events / a.days)[0];
  const muscleSentence = !ma?.ready
    ? `Wadenkrämpfe je Phase erscheinen ab ${MIN_EVENT_DAYS} Tagen mit Zucken oder Krampf (bisher ${ma?.eventDays ?? 0}).`
    : (() => {
        const z = ma.findings.find((f) => f.group === "zyklus" && f.more);
        if (z) return z.text;
        return "Zucken und Krämpfe verteilen sich bisher ohne deutlichen Unterschied über den Zyklus.";
      })();

  let effectSentence = `Unterschiede je Phase erscheinen ab je ${MIN_DAYS} Nächten mit und ohne einen Einfluss in dieser Phase.`;
  if (lutStrongest && Math.abs(lutStrongest.luteal as number) >= 2) {
    const f = lutStrongest.follikel;
    effectSentence = `„${lutStrongest.label}“ wirkt in deiner Lutealphase am stärksten: HRV in der Nacht danach ${lutStrongest.luteal! > 0 ? "+" : "−"}${ms(Math.abs(lutStrongest.luteal!))}${f !== null ? `, in der Follikelphase ${f > 0 ? "+" : "−"}${ms(Math.abs(f))}` : ""}.`;
  } else if (effectRows.length) effectSentence = "Bisher zeigt keiner der Einflüsse je Phase einen deutlichen Unterschied bei der HRV.";

  const curSentence = !bcd.cycles
    ? `Der Vergleich mit früheren Zyklen erscheint ab 2 Zyklen mit ${m.label}-Werten.`
    : (() => {
        const i = [...bcd.current.keys()].reverse().find((k) => bcd.current[k] !== null && bcd.usual[k] !== null);
        if (i === undefined) return `${m.label} im laufenden Zyklus: noch keine Werte zum Vergleichen.`;
        // Schnitt der Abweichung an den letzten bis zu 3 Tagen mit beiden Werten
        const diffs: number[] = [];
        for (let j = Math.max(0, i - 2); j <= i; j++) {
          const c = bcd.current[j];
          const u = bcd.usual[j];
          if (c !== null && u !== null) diffs.push(c - u);
        }
        const avg = diffs.reduce((a, b) => a + b, 0) / Math.max(1, diffs.length);
        const smallStep = metric === "schlaf" ? 0.25 : 2;
        return Math.abs(avg) < smallStep ? `${m.label} verläuft in diesem Zyklus wie in deinen früheren Zyklen.` : `${m.label} liegt in diesem Zyklus zuletzt ${avg > 0 ? "über" : "unter"} dem Schnitt deiner früheren Zyklen.`;
      })();

  return (
    <>
      <ErfassenGruppe titel="Nächste Periode">
        <ErfassenZeile
          icon="tropfen"
          ton="blutung"
          titel={ct.window ? windowText(ct.window, today) : "Noch kein Fenster"}
          text={[ct.window ? (ct.window.earliest === ct.window.latest ? date(ct.window.earliest) : `${date(ct.window.earliest)}–${date(ct.window.latest)}`) : ct.cycleDay !== null ? "Periodenfenster ab 2 Zyklen" : "Trag deine Periode im Tagebuch ein, dann schätzt die App die Phase.", ct.fromGarmin ? "Beginn aus Garmin" : ""].filter(Boolean).join(" · ")}
          rechts={faellig ? "keins" : "weiter"}
          onClick={faellig ? undefined : () => router.push(ziel)}
        />
        {faellig && <PeriodStartQuick today={today} onChanged={onChanged ?? (() => {})} />}
      </ErfassenGruppe>

      <TwoCol
        left={
          <>
      {rule && ct.cycleDay !== null && <Rosette day={today} data={{ ...data, diary: longDiary }} rule={rule} weiter={{ href: "/zyklus/jahresring", label: "Jahresring" }} />}

      {phase && (
        <section className="card">
          <h2>{phase.label}</h2>
          <span className="chip chip-cycle">Du bist hier{span ? ` · ${date(span.from)} – ${date(span.to)}` : ""}</span>
          <p>{phase.pattern}</p>
          <p className="meta">Vorschlag: {phase.suggestion}. Anstrengung (1–10): {phase.rpe}. {phase.hint}</p>
        </section>
      )}

      <ZyklusWoche today={today} diary={longDiary} />
          </>
        }
        right={
          <>
      {zeile}

      {zeigt("werte") && phase && (
        <section className="card">
          <span className="meta">Heute in deinem Zyklus · {phase.label}</span>
          <h2>
            {near.length
              ? `Um diesen Zyklustag trägst du oft ${near.slice(0, 2).map((n) => `„${n.label}“`).join(" und ")} ein.`
              : profile.some((p) => p.phase !== null)
                ? `So sehen deine Werte in ${phase.inPhase} aus.`
                : `Für ${phase.inPhase} fehlen noch Tage mit Messwerten.`}
          </h2>
          <div className="factor-list">
            {profile.map((p) => (
              <div key={p.key} className="card-row list-line">
                <div className="stack">
                  <span className="row-strong">{p.label}</span>
                  <span className="meta">{p.phase === null ? `${p.n} von ${MIN_DAYS} Tagen in dieser Phase` : `Schnitt aller Tage ${p.all !== null ? p.fmt(p.all) : "–"}`}</span>
                </div>
                <span className="range-row-value">{p.phase === null ? "–" : p.fmt(p.phase)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {zeigt("werte") && (
      <section className="card">
        <span className="meta">{m.label} nach Zyklustag · dieser Zyklus und frühere</span>
        <h2>{curSentence}</h2>
        <ChipWahl label="Messwert" optionen={CYCLE_METRICS.map((k) => ({ key: k, label: METRICS[k].label }))} gewaehlt={[metric]} onChange={(k) => k[0] && setMetric(k[0] as MetricKey)} />
        {ct.cycleDay !== null ? (
          <CycleDayChart d={bcd} fmt={m.fmt} tone={tone(metric)} label={`${m.label} nach Zyklustag: dieser Zyklus gegen den Schnitt von ${bcd.cycles} früheren Zyklen`} />
        ) : (
          <p>Die Ansicht nach Zyklustag erscheint, sobald eine Periode im Tagebuch steht.</p>
        )}
        <div className={`legend cb-${tone(metric)}`}>
          <span><i className="cb-key-line" />Dieser Zyklus</span>
          <span><i className="cb-key-usual" />Schnitt aus {bcd.cycles} früheren Zyklen</span>
        </div>
        <Link href={`/wert/${metric}`} className="settings-link">{m.label} im Verlauf <Icon name="weiter" size={14} /></Link>
      </section>
      )}

      {zeigt("symptome") && <CycleHistory teil="symptome" today={today} diary={longDiary} flashes={flashes} showFlashes={showFlashes} muscle={extra ? muscle : undefined} />}

      {zeigt("symptome") && extra && muscleTotal > 0 && (
        <section className="card">
          <span className="meta">Wadenzucken und Krämpfe · je Phase</span>
          <h2>{muscleSentence}</h2>
          {phaseRows.map((r) => (
            <div key={r.group} className="card-row list-line">
              <div className="stack">
                <span className="row-strong">{r.label}</span>
                <span className="meta">an {r.events} von {r.days} Tagen</span>
              </div>
              <span className="range-row-value">{pct(r)} %{ma?.ready && r === peakPhase && r.events > 0 ? " · am häufigsten" : ""}</span>
            </div>
          ))}
          <Link href="/gesundheit?t=koerper" className="settings-link">Alle Muster zu den Waden <Icon name="weiter" size={14} /></Link>
        </section>
      )}

      {zeigt("stimmung") && <StimmungKarte today={today} data={{ ...data, diary: longDiary }} />}

      {zeigt("gewohnheiten") && (
      <section className="card">
        <span className="eyebrow">Täglich aktualisiert · was dir guttut je Phase</span>
        <h2 className="card-title-lg">{effectSentence}</h2>
        <Details id="zyklus.gewohnheiten" label="Balken je Phase und Grundlage">
        {effectRows.length > 0 && (
          <DivergingBars fmt={ms} scaleMin={8} neg="HRV niedriger" pos="HRV höher" label={`HRV in der Nacht danach je Phase: ${effectRows.map((r) => `${r.label} ${r.note} ${r.value! > 0 ? "plus" : "minus"} ${ms(Math.abs(r.value!))}`).join(", ")}`} rows={effectRows} />
        )}
        {waiting.length > 0 && <span className="meta">Noch zu wenige Nächte: {waiting.join(", ")}.</span>}
        </Details>
      </section>
      )}

      {zeigt("perioden") && <CycleHistory teil="perioden" today={today} diary={longDiary} flashes={flashes} showFlashes={showFlashes} />}

      <Link href="/gesundheit" className="card card-link-row">
        <span className="stack">
          <span className="row-strong">Weitere Muster und Gewohnheiten</span>
        </span>
        <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
      </Link>
          </>
        }
      />
    </>
  );
}
