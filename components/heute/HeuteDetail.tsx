"use client";

import { useRefresh } from "@/lib/refresh";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DayBars } from "@/components/charts";
import DetailKopf, { DetailTag } from "@/components/heute/DetailKopf";
import DaySentence from "@/components/heute/DaySentence";
import FactorList from "@/components/heute/FactorList";
import ExplainCard from "@/components/ui/ExplainCard";
import DayCurveCard from "@/components/heute/DayCurveCard";
import LoadCard from "@/components/heute/LoadCard";
import SleepCard from "@/components/heute/SleepCard";
import UrsachenKarte from "@/components/heute/UrsachenKarte";
import EnergyCard from "@/components/heute/EnergyCard";
import { countInRange, positionIn } from "@/lib/baseline";
import { energyDay } from "@/lib/energie";
import { duration, stressDay, stressSentence } from "@/lib/stress";
import { dayRule, estWord, PHASES, STAGE_ORDER, STAGES, windowText, type DayRule } from "@/lib/cycle";
import { clock, isoDay, longDate, shiftDay } from "@/lib/dates";
import { dayIntensity, garminWeekIntensity, weekIntensity, WHO_MINUTES, WHO_STRENGTH_DAYS } from "@/lib/trainingLoad";
import { activityLabel } from "@/lib/garmin";
import { sportOf, type Sport } from "@/lib/training";
import type { Data } from "@/lib/insights";
import { loadInsightData } from "@/lib/insightData";
import { useFeatures } from "@/lib/prefs";
import { DETAILS, type DetailKey } from "@/lib/heuteDetails";
import { hm, loadByDay, metricRow, readinessFactors, readinessWhy, sleepNeed, vitalRows } from "@/lib/today";
import { sleepRows, sleepScore, sleepSentence, sleepWord, spo2Warning } from "@/lib/schlaf";


const GLOW: Record<DetailKey, string> = { readiness: "heute", schlaf: "gesundheit", belastung: "training", stress: "stress", energie: "heute", intensitaet: "training" };

// Detailseite hinter einem Ring auf Heute (Aufbau nach Whoop: großer Wert, Einflussgrößen, ein Satz).
// Zeigt den Tag aus ?tag=, sonst heute.
export default function HeuteDetail({ k, day: dayParam }: { k: DetailKey; day?: string }) {
  const today = isoDay();
  const day = dayParam && /^\d{4}-\d{2}-\d{2}$/.test(dayParam) && dayParam <= today ? dayParam : today;
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const feat = useFeatures();

  const load = useCallback(async () => {
    try {
      const d = await loadInsightData();
      if (d) setData(d);
    } catch (e) {
      setError("Daten konnten nicht geladen werden: " + (e instanceof Error ? e.message : String(e)));
    }
  }, []);
  useRefresh(load);
  useEffect(() => {
    load();
  }, [load]);

  const rule = data ? dayRule(day, data) : null;
  const isToday = day === today;
  const now = new Date();
  const nowMinute = isToday ? now.getHours() * 60 + now.getMinutes() : 24 * 60 - 1;

  return (
    <>
      <header className="detail-head">
        <div className="page-glow" data-tone={GLOW[k]} aria-hidden="true" />
        <div className="detail-head-row">
          <Link href="/" className="detail-back" aria-label="Zurück zu Heute">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="detail-title">{DETAILS[k]}</h1>
          <span className="detail-back" aria-hidden="true" />
        </div>
        <DetailTag k={k} day={day} today={today} label={isToday ? "Heute" : longDate(new Date(day + "T12:00:00"))} />
      </header>

      {error && <p className="alert" role="alert">{error}</p>}
      {!data && !error && <p className="meta">Lädt …</p>}

      {data && rule && k === "readiness" && <ReadinessDetail day={day} data={data} rule={rule} showGarmin={feat.garmin} />}

      {data && k === "schlaf" && <SleepDetail day={day} data={data} />}

      {data && rule && k === "belastung" && <LoadCard day={day} data={data} target={rule.target} hero nowMinute={nowMinute} />}
      {data && rule && k === "belastung" && <DayCurveCard kind="steps" day={day} data={data} />}

      {data && k === "stress" && <StressDetail day={day} data={data} />}

      {data && k === "energie" && <EnergyDetail day={day} data={data} nowMinute={nowMinute} />}

      {data && rule && k === "intensitaet" && <IntensityDetail day={day} data={data} rule={rule} isToday={isToday} nowMinute={nowMinute} />}
    </>
  );
}

const de1 = (v: number) => v.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const shortDay = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
const LEGEND_30 = "Heute gegen deine letzten 30 Tage, zyklusabhängige Werte gegen frühere Tage derselben Phase";

// Readiness (nach Whoop „Erholung“): großer Ring, Stufenleiste, vier Faktoren mit Pfeil, Satz, Vorschlag, weitere Werte der Nacht
function ReadinessDetail({ day, data, rule, showGarmin }: { day: string; data: Data; rule: DayRule; showGarmin: boolean }) {
  if (rule.level === "warnzeichen") {
    return (
      <section className="card">
        <div className="suggest suggest-warn" role="alert">
          <span className="row-strong">{rule.title}</span>
          <span>{rule.text}</span>
        </div>
      </section>
    );
  }
  const { value, stage, label, missing } = rule.readiness;
  const factors = readinessFactors(day, data);
  const count = countInRange(factors.map((f) => ({ value: f.value, range: f.base.active })));
  const reason = readinessWhy(factors, label);
  const tone = rule.level === "phase" ? (rule.cycle.phase ? "suggest-cycle" : "") : rule.level === "reha" ? "suggest-training" : "suggest-warn";
  const phase = rule.cycle.phase ? PHASES[rule.cycle.phase].label : null;
  const night = showGarmin ? vitalRows(day, data).filter((r) => r.key !== "hrv" && r.key !== "ruhepuls") : [];

  return (
    <>
      <DetailKopf k="readiness" day={day} data={data} tone="recovery" value={missing ? 0 : value / 10} center={missing ? "–" : de1(value)} caption={label} label={missing ? "Readiness: Daten fehlen" : `Readiness ${de1(value)} von 10, ${label}`} />
      <ExplainCard plain tone="recovery" question={missing ? undefined : `Warum ist meine Readiness heute ${de1(value)} von 10 („${label}“)?`}>
        {reason ?? (count.total ? `${count.inRange} von ${count.total} Faktoren in deinem Bereich.` : "Deine Bereiche entstehen ab 14 Tagen Daten.")}
      </ExplainCard>
      <div className="stage-bar" aria-label={`Stufe: ${label}`}>
        {STAGE_ORDER.map((st) => (
          <div key={st} className="stage" data-on={!missing && st === stage}>
            <span />
            <small>{STAGES[st]}</small>
          </div>
        ))}
      </div>

      <UrsachenKarte data={data} day={day} werte={["hrv", "ruhepuls"]} />

      <section className="card detail-card">
        <FactorList rows={factors} legend={LEGEND_30} />
      </section>


      <div className={"suggest " + tone}>
        <span className="row-strong">{rule.title}</span>
        <span>{rule.text}</span>
      </div>

      {night.length > 0 && (
        <section className="card detail-card">
          <span className="eyebrow">Weitere Werte der Nacht</span>
          <FactorList rows={night} tone="neutral" legend="Heute gegen deine letzten 30 Tage" />
        </section>
      )}

      <p className="meta">
        {rule.cycle.cycleDay !== null ? `Zyklustag ${rule.cycle.cycleDay}${phase ? " · " + phase + " " + estWord(rule.cycle) : ""}` : "Zyklus: noch keine Periode im Tagebuch"}
        {rule.cycle.window ? ` · ${windowText(rule.cycle.window, isoDay())} (${rule.cycle.window.earliest === rule.cycle.window.latest ? shortDay(rule.cycle.window.earliest) : `${shortDay(rule.cycle.window.earliest)}–${shortDay(rule.cycle.window.latest)}`})` : ""}
      </p>
    </>
  );
}

// Schlaf: Ring mit Gesamtwert aus Menge und Erholsam (lib/schlaf.ts), Faktoren mit drei Stufen, Satz, Schlafbedarf, Phasen und 7 Nächte
function SleepDetail({ day, data }: { day: string; data: Data }) {
  const score = sleepScore(day, data);
  const need = sleepNeed(day, data.daily, data.acts);
  const rows = sleepRows(day, data);
  const warn = spo2Warning(day, data);

  return (
    <>
      <DetailKopf k="schlaf" day={day} data={data} tone="sleep" value={(score.total ?? 0) / 100} center={score.total === null ? "–" : String(score.total)} caption={score.word ?? "kein Wert"} label={score.total === null ? "Schlaf: noch kein Wert" : `Schlaf ${score.total} von 100, ${score.word}`} />
      <ExplainCard plain tone="sleep" question="Wie kann ich meinen Schlaf verbessern?">
        {sleepSentence(day, data, score)}
      </ExplainCard>

      {score.total !== null && (
        <section className="card zusammen">
          <span className="eyebrow">Zusammensetzung</span>
          <div className="today-glance">
          <div className="today-tile">
            <div className="today-tile-text">
              <span className="today-tile-label">Menge</span>
              <span className="today-tile-value">{score.pct} %</span>
              <span className="today-tile-word">vom Bedarf</span>
            </div>
          </div>
          <div className="today-tile">
            <div className="today-tile-text">
              <span className="today-tile-label">Erholsam</span>
              <span className="today-tile-value">{score.rest ?? "–"}</span>
              <span className="today-tile-word">{score.rest === null ? "zu wenig Werte" : sleepWord(score.rest)}</span>
            </div>
          </div>
          </div>
        </section>
      )}


      <section className="card detail-card">
        <FactorList rows={rows} mode="stufen" tone="sleep" />
      </section>

      {warn && (
        <section className="card">
          <span className="eyebrow">Sauerstoff in der Nacht</span>
          <p>In mehreren Nächten fiel der Sauerstoff im Schlaf unter 88 %. Lass das ärztlich abklären.</p>
        </section>
      )}

      <UrsachenKarte data={data} day={day} werte={["schlaf"]} />

      <section className="card">
        <span className="eyebrow">Schlafbedarf heute Nacht</span>
        <p className="value-big">etwa {hm(need.hours)}</p>
        <span className={need.debtH >= 0.25 ? "debt-line" : "meta"}>
          {!need.baseFromData ? "Schlafschuld zählt ab 14 Nächten mit Schlafwerten." : need.debtH < 0.25 ? "Diese Woche keine Schlafschuld." : `Diese Woche etwa ${hm(need.debtH)} unter deinem Grundbedarf.`}
        </span>
        <ul className="derive-list">
          <li>
            Grundbedarf {hm(need.baseH)} {need.baseRaised ? "(mindestens 7 Stunden, dein üblicher Schlaf liegt darunter)" : need.baseFromData ? "(dein üblicher Schlaf der letzten 30 Nächte)" : "(Startwert, eigener Wert ab 14 Nächten)"}
          </li>
          <li>
            Schlafschuld der letzten 7 Nächte {hm(need.debtH)}, davon {need.debtAddMin} min dazu
          </li>
          <li>{need.loadAddMin ? `${need.loadAddMin} min dazu nach deiner Belastung` : "Kein Zuschlag für Belastung"}</li>
        </ul>
      </section>

      <section className="card">
        <span className="eyebrow">Schlafphasen und 7 Nächte</span>
        <SleepCard data={data} />
      </section>
    </>
  );
}

// Stress (nach Whoop „Stress-Monitor“): Halbbogen 0–100 in Türkis, Satz, Aufteilung, Tag gegen üblichen Wochentag.
// Verlauf über den Tag aus den Zwischenständen der Abrufe (DayCurveCard).
function StressDetail({ day, data }: { day: string; data: Data }) {
  const s = stressDay(day, data.daily);
  const synced = data.daily.find((d) => d.day === day)?.synced_at;
  const max = Math.max(s.value ?? 0, s.usual ?? 0, 1);
  return (
    <>
      <DetailKopf k="stress" day={day} data={data} tone="stress" value={(s.value ?? 0) / 100} center={s.value === null ? "–" : String(s.value)} caption={s.word ?? "kein Wert"} label={s.value === null ? "Stress: noch kein Wert" : `Stress im Tagesschnitt ${s.value} von 100, ${s.word}`} meta={synced ? `Stand ${clock(new Date(synced))}` : undefined} />

      <ExplainCard plain tone="stress" question={s.value === null ? undefined : `Mein Stress liegt heute bei ${s.value} (${s.word}). Was kann ich dagegen tun?`}>
        {stressSentence(s)}
      </ExplainCard>

      {s.split && (
        <section className="card">
          <span className="eyebrow">So verteilt sich dein Tag</span>
          <div className="split-bars" role="img" aria-label={`Aufteilung: ${s.split.map((p) => `${p.label} ${Math.round(p.share * 100)} Prozent, ${duration(p.seconds)}`).join(", ")}`}>
            {s.split.map((p, i) => (
              <div key={p.key} className="split-row">
                <div className="split-head">
                  <span>{p.label}</span>
                  <span>
                    <strong>{Math.round(p.share * 100)} %</strong> · {duration(p.seconds)}
                  </span>
                </div>
                <div className="split-track">
                  <span className={`split-fill stress-${i}`} style={{ width: `${Math.max(1, p.share * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {s.value !== null && (
        <section className="card">
          <span className="eyebrow">Tag gesamt</span>
          <h2>{s.usual === null ? `Der Vergleich mit einem üblichen ${s.weekday} entsteht ab 3 Wochen.` : Math.abs(s.value - s.usual) < 5 ? `So ruhig wie ein üblicher ${s.weekday}.` : s.value < s.usual ? `Ruhiger als ein üblicher ${s.weekday}.` : `Angespannter als ein üblicher ${s.weekday}.`}</h2>
          <div className="split-bars">
            {[
              ["Heute", s.value, "stress-3"],
              [`Üblicher ${s.weekday}`, s.usual, "stress-1"],
            ].map(([l, v, c]) =>
              v === null ? null : (
                <div key={l as string} className="split-row">
                  <div className="split-head">
                    <span>{l}</span>
                    <strong>{Math.round(v as number)}</strong>
                  </div>
                  <div className="split-track">
                    <span className={`split-fill ${c}`} style={{ width: `${((v as number) / max) * 100}%` }} />
                  </div>
                </div>
              ),
            )}
          </div>
        </section>
      )}

      <DayCurveCard kind="stress" day={day} data={data} />

      <p className="meta"><a href="#verlauf">Stress über die Zeit ↓</a></p>
    </>
  );
}

// Energie: großer Ring mit der Body Battery jetzt, darunter die Kurve über den Tag mit Hochrechnung und Tagesrhythmus
function EnergyDetail({ day, data, nowMinute }: { day: string; data: Data; nowMinute: number }) {
  const e = energyDay(day, data.daily, data.acts, nowMinute);
  const last = [...e.today].reverse().find((v) => v !== null) ?? null;
  return (
    <>
      <DetailKopf k="energie" day={day} data={data} tone="energy" value={(last ?? 0) / 100} center={last === null ? "–" : String(Math.round(last))} caption="Body Battery" label={last === null ? "Energie: noch kein Wert" : `Body Battery ${Math.round(last)} von 100`} />
      <EnergyCard day={day} data={data} nowMinute={nowMinute} hideValue />
    </>
  );
}

const WEEKDAY = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const STRENGTH: Sport[] = ["kettlebell", "klettern", "karate"];
const listText = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);
const mondayOf = (iso: string) => shiftDay(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7));

// Intensitätsminuten der Woche (Montag bis heute) gegen die Empfehlung der WHO: großer Ring, Satz, Tage der Woche, 4 Wochen.
function IntensityDetail({ day, data, rule, isToday, nowMinute }: { day: string; data: Data; rule: DayRule; isToday: boolean; nowMinute: number }) {
  const im = weekIntensity(day, data);
  const mon = mondayOf(day);
  const byDay = new Map(Array.from({ length: 7 }, (_, i) => shiftDay(mon, i)).map((d) => [d, dayIntensity(d, data)]));
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(mon, i));
  const weeks = Array.from({ length: 4 }, (_, i) => shiftDay(mon, -7 * (3 - i))).map((m) => ({ m, sum: weekIntensity(m === mon ? day : shiftDay(m, 6), data) }));
  const reached = weeks.filter((w) => w.sum >= WHO_MINUTES).length;
  // Belastung nur aus Training (Kraft mit Muskelrechnung), damit Kraft und Bouldern sichtbar werden, die kaum Intensitätsminuten bringen
  const trainLoad = loadByDay(data.acts);
  const actsOn = (d: string) => data.acts.filter((a) => (a.start_local ?? "").slice(0, 10) === d && a.sport_override !== "ignorieren");
  const dayLoad = Math.round(trainLoad.get(day) ?? 0);
  const daySports = [...new Set(actsOn(day).map(activityLabel))];
  const weekSum = Math.round(week.filter((d) => d <= day).reduce((a, d) => a + (trainLoad.get(d) ?? 0), 0));
  const dayWord = isToday ? "Heute" : shortDay(day);
  const loadHead = daySports.length
    ? `${dayWord} ${dayLoad} aus ${listText(daySports)}, diese Woche ${weekSum}.`
    : `${dayWord} kein Training, diese Woche ${weekSum}.`;
  // Krafttage nach WHO: Tage mit Kettlebell, Bouldern oder Karate
  const strength = week
    .filter((d) => d <= day)
    .map((d) => ({ d, sports: [...new Set(actsOn(d).filter((a) => STRENGTH.includes(sportOf(a))).map(activityLabel))] }))
    .filter((x) => x.sports.length);
  const strengthHead =
    strength.length >= WHO_STRENGTH_DAYS
      ? `Kraft an ${strength.length} Tagen, Empfehlung erreicht.`
      : strength.length
        ? `Kraft an ${strength.length} von ${WHO_STRENGTH_DAYS} Tagen.`
        : `Diese Woche noch kein Krafttag, Empfehlung ${WHO_STRENGTH_DAYS}.`;
  return (
    <>
      <DetailKopf k="intensitaet" day={day} data={data} tone="training" value={im / WHO_MINUTES} center={String(im)} caption={`von ${WHO_MINUTES} min`} label={`Intensitätsminuten diese Woche ${im} von ${WHO_MINUTES}`} meta={`Montag bis ${isToday ? "heute" : shortDay(day)} · davon Garmin ${garminWeekIntensity(day, data)} min`} />

      <DaySentence focus="intensitaet" day={day} data={data} rule={rule} nowMinute={nowMinute} isToday={isToday} showLoad={false} />

      <DayCurveCard kind="intensity" day={day} data={data} />

      <section className="card">
        <span className="eyebrow">Diese Woche</span>
        <h2>{im >= WHO_MINUTES ? "Wochenziel erreicht." : `Noch ${WHO_MINUTES - im} Minuten bis ${WHO_MINUTES}.`}</h2>
        <DayBars
          tone="training"
          fmt={(v) => `${Math.round(v)} min`}
          label={`Intensitätsminuten je Tag: ${week.map((d) => `${WEEKDAY[new Date(d + "T12:00:00").getDay()]} ${d > day ? "noch offen" : `${byDay.get(d) ?? 0} Minuten`}`).join(", ")}`}
          bars={week.map((d) => ({ label: WEEKDAY[new Date(d + "T12:00:00").getDay()], value: d > day ? null : (byDay.get(d) ?? 0), today: d === day, date: d }))}
        />
      </section>

      <section className="card">
        <span className="eyebrow">Letzte 4 Wochen</span>
        <h2>{reached === 0 ? "In keiner der letzten 4 Wochen 150 Minuten erreicht." : `In ${reached} von 4 Wochen 150 Minuten erreicht.`}</h2>
        <DayBars
          tone="training"
          fmt={(v) => `${Math.round(v)} min`}
          label={`Intensitätsminuten je Woche: ${weeks.map((w) => `Woche ab ${shortDay(w.m)} ${w.sum} Minuten`).join(", ")}`}
          target={WHO_MINUTES}
          targetLabel={`Empfehlung ${WHO_MINUTES} min`}
          bars={weeks.map((w) => ({ label: shortDay(w.m), value: w.sum, today: w.m === mon, tip: `Woche ab ${shortDay(w.m)}` }))}
        />
      </section>

      <section className="card">
        <span className="eyebrow">Belastung aus Training</span>
        <h2>{loadHead}</h2>
        <DayBars
          tone="training"
          fmt={(v) => String(Math.round(v))}
          label={`Belastung aus Training je Tag: ${week.map((d) => `${WEEKDAY[new Date(d + "T12:00:00").getDay()]} ${d > day ? "noch offen" : Math.round(trainLoad.get(d) ?? 0)}`).join(", ")}`}
          bars={week.map((d) => ({ label: WEEKDAY[new Date(d + "T12:00:00").getDay()], value: d > day ? null : Math.round(trainLoad.get(d) ?? 0), today: d === day, date: d }))}
        />
      </section>

      <section className="card">
        <span className="eyebrow">Kraft · Empfehlung der WHO</span>
        <h2>{strengthHead}</h2>
        {strength.map((x) => (
          <div key={x.d} className="list-row">
            <span className="list-date">{WEEKDAY[new Date(x.d + "T12:00:00").getDay()]}, {shortDay(x.d)}</span>
            <span>{listText(x.sports)}</span>
          </div>
        ))}
      </section>

    </>
  );
}
