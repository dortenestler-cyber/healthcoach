"use client";

import { Details, useAbschnitte } from "@/components/ui/Pille";
import DeinMonatKarte from "@/components/gesundheit/DeinMonatKarte";
import Zeitstrahl, { type Spur } from "@/components/gesundheit/Zeitstrahl";
import KoerperKarte, { type Stelle } from "@/components/gesundheit/KoerperKarte";
import EinnahmenRosette from "@/components/gesundheit/EinnahmenRosette";
import SpanSwitch from "@/components/ui/SpanSwitch";

import { trainingPatterns } from "@/lib/trainingInsights";
import { useRefresh } from "@/lib/refresh";
import Link from "next/link";
import { Row } from "@/components/SettingsView";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay, shortDate } from "@/lib/dates";
import { SPOTS, ILLNESSES, notPaused, type Illness, type Injury, type Intake, type Medication } from "@/lib/health";
import { DEFAULT_HABITS, loadHabits, type Habit } from "@/lib/habits";
import { hrvEffect, MIN_NIGHTS } from "@/lib/habitStats";
import { loadInsightData, peekInsightData, loadMusterExtra } from "@/lib/insightData";
import { patterns, type Data } from "@/lib/insights";
import { groupsFor } from "@/lib/intakes";
import { signAnalysis } from "@/lib/anzeichen";
import { MIN_EVENT_DAYS, type MusterExtra } from "@/lib/muster";
import { phaseBand, PHASES } from "@/lib/cycle";
import { ZusammenhangListe } from "@/components/ui/Zusammenhang";
import { deinMonat } from "@/lib/deinMonat";
import { useFeatures } from "@/lib/prefs";
import { zeitraum, type Zeitraum } from "@/lib/zeitraum";

const ms = (v: number) => `${Math.round(v)} ms`;
const kg = (v: number) => `${v.toLocaleString("de-DE", { maximumFractionDigits: 1 })} kg`;
const SPANNEN: Zeitraum[] = ["7T", "30T", "3M"];
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const kurzTag = (iso: string) => shortDate(new Date(iso + "T12:00:00"));
const mal = (n: number) => (n === 1 ? "1 Tag" : `${n} Tage`);

// Gesundheit › Überblick: Coach-Hinweis, Einnahmen heute (Mini-Rosette), Zeitstrahl über alle Themen, Körperkarte und Krankheit nur
// wenn gerade etwas ist, was dir guttut als Zeilen, Dein Monat, Muster und die Wege zu den Unterseiten.
// Muster mit Zyklusbezug stehen auf der Seite Zyklus.
export default function OverviewSection() {
  const feat = useFeatures();
  const [data, setData] = useState<Data | null>(() => peekInsightData());
  const [extra, setExtra] = useState<MusterExtra | null>(null);
  const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
  const [meds, setMeds] = useState<Medication[]>([]);
  const [intake, setIntake] = useState<{ done: number; total: number } | null>(null);
  const [illness, setIllness] = useState<Illness | null>(null);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [allInj, setAllInj] = useState<Injury[]>([]);
  const [allIll, setAllIll] = useState<Illness[]>([]);
  const [weights, setWeights] = useState<{ day: string; wert: number }[]>([]);
  const [error, setError] = useState("");
  const [span, setSpan] = useState<Zeitraum>("30T");
  const [wahl, setWahl] = useState<string | null>(null);
  const today = isoDay();

  // Abschnitte ein- und ausblenden (Konzept Einfach, Paket 8)
  const abschnitte = useAbschnitte("gesundheit.ueberblick", [
    ["guttut", "Was dir guttut"],
    ["monat", "Dein Monat"],
    ["muster", "Muster"],
  ]);
  const [tick, setTick] = useState(0); // Neu laden (Konzept Datenaktualisierung)
  useRefresh(() => setTick((t) => t + 1));
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    const von = isoDay(daysAgo(95));
    loadInsightData().then(setData).catch((e) => setError("Daten konnten nicht geladen werden: " + (e instanceof Error ? e.message : String(e))));
    loadMusterExtra().then(setExtra).catch(() => undefined);
    loadHabits(sb).then(setHabits).catch(() => undefined);
    Promise.all([
      sb.from("medications").select("*").eq("active", true),
      sb.from("medication_intakes").select("id, medication_id, at, as_needed, slot, day").eq("day", today),
      sb.from("illnesses").select("*").is("ended_on", null).limit(1),
      sb.from("injuries").select("*").is("ended_on", null),
      sb.from("illnesses").select("*").gte("started_on", isoDay(daysAgo(200))),
      sb.from("injuries").select("*").or(`ended_on.is.null,ended_on.gte.${von}`),
      sb.from("body_measurements").select("day, weight_kg").gte("day", von).not("weight_kg", "is", null).order("day"),
    ]).then(([m, t, il, inj, all, allI, w]) => {
      setAllIll((all.data ?? []) as Illness[]);
      const mm = notPaused((m.data ?? []) as Medication[], today);
      setMeds(mm);
      const groups = groupsFor(mm, (t.data ?? []) as Intake[]);
      const items = groups.flatMap((g) => g.items);
      setIntake({ done: items.filter((i) => i.done).length, total: items.length });
      setIllness(((il.data ?? []) as Illness[])[0] ?? null);
      setInjuries((inj.data ?? []) as Injury[]);
      setAllInj((allI.data ?? []) as Injury[]);
      setWeights(((w.data ?? []) as { day: string; weight_kg: number | string }[]).map((r) => ({ day: r.day, wert: Number(r.weight_kg) })));
    });
  }, [today, tick]);

  const from = isoDay(daysAgo(90));
  const effects = data
    ? habits
        .map((h) => ({ h, c: hrvEffect(data, h.key, from) }))
        .filter((x) => x.c.nWith > 0)
    : [];
  const ready = effects.filter((x) => x.c.diff !== null).sort((a, b) => (b.c.diff as number) - (a.c.diff as number));
  const waiting = effects.filter((x) => x.c.diff === null);
  const best = ready[0];
  // Anzeichen-Muster (Sammelliste Punkt 19): nur zeigen, wenn es schon Anzeichen gibt
  const signs = data ? signAnalysis(data, { muscle: [], intakes: [], illnesses: allIll }, today) : null;
  const signsShown = signs && signs.eventDays > 0 ? signs : null;
  // Training-Muster nur, wenn sie schon etwas zeigen; alle stehen unter Training › Insights
  const more = data ? [...patterns(data).filter((p) => p.key !== "zyklus"), ...trainingPatterns(data).filter((p) => p.ready)] : [];

  // ---------- Zeitstrahl
  const regular = meds.filter((m) => m.regular && !m.as_needed);
  const anzahl = zeitraum(span).days;
  const tage = useMemo(() => Array.from({ length: anzahl }, (_, i) => addDays(today, i - (anzahl - 1))), [anzahl, today]);
  const proTag = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const i of extra?.intakes ?? []) {
      if (!m.has(i.day)) m.set(i.day, new Set());
      m.get(i.day)!.add(i.name);
    }
    return m;
  }, [extra]);
  const plan = regular.length;
  const muskelTage = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of extra?.muscle ?? []) if (e.intensity >= 1) m.set(e.day, Math.max(m.get(e.day) ?? 0, e.intensity));
    return m;
  }, [extra]);
  const phasen = useMemo(() => (feat.zyklus && data && tage.length ? phaseBand(tage, data.diary) : null), [feat.zyklus, data, tage]);
  const hatPhasen = !!phasen && phasen.some((p) => p);

  const spuren: Spur[] = [];
  if (feat.medikamente && plan > 0 && extra) {
    spuren.push({
      key: "einnahmen",
      label: "Einnahmen",
      art: "punkte",
      farbe: "var(--recovery)",
      punkte: tage.filter((d) => d < today || proTag.has(d)).map((d) => ({ day: d, voll: (proTag.get(d)?.size ?? 0) >= plan })),
    });
  }
  const beschwerdeTage = tage.filter((d) => muskelTage.has(d));
  if (feat.muskeln && beschwerdeTage.length) {
    spuren.push({ key: "beschwerden", label: "Beschwerden", art: "punkte", farbe: "var(--warn)", punkte: beschwerdeTage.map((d) => ({ day: d, voll: true })) });
  }
  const ill = allIll.filter((x) => feat.krankheit && x.started_on <= today && (x.ended_on ?? today) >= tage[0]);
  const inj = allInj.filter((x) => feat.verletzung && x.started_on <= today && (x.ended_on ?? today) >= tage[0]);
  if (ill.length || inj.length) {
    spuren.push({
      key: "krank",
      label: "Krank",
      art: "balken",
      balken: [
        ...ill.map((x) => ({ von: x.started_on, bis: x.ended_on ?? today, farbe: "var(--warn)" })),
        ...inj.map((x) => ({ von: x.started_on, bis: x.ended_on ?? today, farbe: "var(--training)" })),
      ],
    });
  }
  const gewichte = weights.filter((x) => x.day >= tage[0]);
  if (gewichte.length > 1) spuren.push({ key: "gewicht", label: "Gewicht", art: "linie", farbe: "var(--sleep)", werte: gewichte });

  const volleTage = tage.filter((d) => d < today && (proTag.get(d)?.size ?? 0) >= plan).length;
  const vergangen = tage.filter((d) => d < today).length;
  const satzTeile: string[] = [];
  if (spuren.some((s) => s.key === "beschwerden")) satzTeile.push(`Zucken oder Krampf an ${mal(beschwerdeTage.length)}`);
  if (spuren.some((s) => s.key === "einnahmen") && vergangen > 0) satzTeile.push(`alle Einnahmen an ${volleTage} von ${vergangen} Tagen`);
  if (ill.length) satzTeile.push(`krank an ${mal(new Set(ill.flatMap((x) => tage.filter((d) => d >= x.started_on && d <= (x.ended_on ?? today)))).size)}`);
  const titel = satzTeile.length ? satzTeile.join(", ") + "." : zeitraum(span).last.replace(/^./, (c) => c.toUpperCase()) + ".";

  const tagText = (d: string) => {
    const teile: string[] = [kurzTag(d)];
    const ph = phasen?.[tage.indexOf(d)];
    if (ph) teile.push(PHASES[ph].label);
    if (muskelTage.has(d)) teile.push("Zucken oder Krampf");
    if (feat.medikamente && plan > 0 && (d < today || proTag.has(d))) teile.push(`Einnahmen ${Math.min(proTag.get(d)?.size ?? 0, plan)} von ${plan}`);
    const k = ill.find((x) => x.started_on <= d && (x.ended_on ?? today) >= d);
    if (k) teile.push(ILLNESSES.find((x) => x.key === k.kind)?.label ?? "krank");
    const v = inj.find((x) => x.started_on <= d && (x.ended_on ?? today) >= d);
    if (v) teile.push(SPOTS[v.spot]?.label ?? "verletzt");
    const g = weights.find((x) => x.day === d);
    if (g) teile.push(kg(g.wert));
    return teile.join(" · ");
  };

  // Mini-Rosette: Anteil der Einnahmen an den letzten 28 Tagen
  const rosetteTage = Array.from({ length: 28 }, (_, i) => {
    const d = addDays(today, i - 27);
    if (!plan) return null;
    if (d === today) return intake && intake.total ? intake.done / intake.total : null;
    return Math.min(1, (proTag.get(d)?.size ?? 0) / plan);
  });

  // ---------- Körperkarte: nur mit aktiver Verletzung oder Beschwerde in den letzten 14 Tagen
  const jungeBeschwerden = [...muskelTage.keys()].filter((d) => d >= addDays(today, -13));
  const stellen: Stelle[] = [];
  if (feat.verletzung) for (const x of injuries) stellen.push({ spot: x.spot, text: `${x.kind ?? "Verletzung"} seit ${kurzTag(x.started_on)}`, href: "/gesundheit?t=krankverl" });
  if (feat.muskeln && jungeBeschwerden.length) stellen.push({ spot: "wade", text: `Zucken oder Krampf an ${mal(jungeBeschwerden.length)} in 14 Tagen`, href: "/gesundheit?t=koerper" });

  const satz = [
    intake && intake.total ? (intake.done === intake.total ? "Alle Einnahmen heute erledigt" : `${intake.done} von ${intake.total} Einnahmen heute erledigt`) : "",
    illness ? `${ILLNESSES.find((x) => x.key === illness.kind)?.label ?? "Krank"} eingetragen` : "",
    injuries[0] ? `${SPOTS[injuries[0].spot]?.label ?? "Verletzung"} in Reha` : "",
  ].filter(Boolean);
  const letztesGewicht = weights[weights.length - 1];

  return (
    <>
      {error && <p className="alert" role="alert">{error}</p>}

      {feat.medikamente && intake && intake.total > 0 && (
        <section aria-label="Heute">
          <EinnahmenRosette tage={rosetteTage} zahl={`${intake.done}/${intake.total}`} wort="Einnahmen" anteil={intake.done / intake.total} />
          <p className="gz-satz">{satz.join(". ")}.</p>
        </section>
      )}

      {spuren.length > 0 && (
        <>
          <h2 className="gz-titel">Dein Körper über die Zeit</h2>
          <SpanSwitch value={span} onChange={(z) => { setSpan(z); setWahl(null); }} options={SPANNEN} />
          <section className="card">
            <h2 className="card-title-lg">{titel}</h2>
            <Zeitstrahl
              tage={tage}
              phasen={hatPhasen ? phasen : null}
              spuren={spuren}
              gewaehlt={wahl}
              onWahl={(d) => setWahl(d === wahl ? null : d)}
              beschreibung={`Zeitstrahl der ${zeitraum(span).last}: ${spuren.map((s) => s.label).join(", ")}`}
            />
            <p className="zs-tag" aria-live="polite">{wahl ? tagText(wahl) : ""}</p>
          </section>
        </>
      )}

      {illness && (
        <section className="card">
          <div className="settings-card">
            <Row label={ILLNESSES.find((x) => x.key === illness.kind)?.label ?? illness.label} note={`Krank seit ${kurzTag(illness.started_on)}`} href="/gesundheit?t=krankverl" />
          </div>
        </section>
      )}

      <KoerperKarte stellen={stellen} />

      {abschnitte.zeile}

      {abschnitte.zeigt("guttut") && (ready.length > 0 || waiting.length > 0) && (
      <section className="card">
        <span className="eyebrow">Was dir guttut</span>
        <h2 className="card-title-lg">
          {best && (best.c.diff as number) >= 2
            ? `Nach „${best.h.label}“ ist deine HRV in der Nacht danach am höchsten.`
            : ready.length
              ? "Bisher hängt keine Gewohnheit deutlich mit deiner HRV zusammen."
              : `Das erscheint ab je ${MIN_NIGHTS} Nächten mit und ohne eine Gewohnheit.`}
        </h2>
        {ready.length > 0 && (
          <div className="factor-table tone-recovery" role="list">
            {ready.map((x) => {
              const d = x.c.diff as number;
              return (
                <Link key={x.h.key} href={`/wert/gewohnheit-${encodeURIComponent(x.h.key)}`} className="factor-line" role="listitem" aria-label={`${x.h.label}: HRV in der Nacht danach ${d > 0 ? "plus" : "minus"} ${ms(Math.abs(d))}`}>
                  <span className="factor-name">{x.h.label}</span>
                  <span className="factor-word">{x.c.nWith} Nächte mit · {x.c.nWithout} ohne</span>
                  <span className="factor-steps" aria-hidden="true">
                    <i data-on={d <= -2} />
                    <i data-on={Math.abs(d) < 2} />
                    <i data-on={d >= 2} />
                  </span>
                  <span className="factor-value">{d > 0 ? "+" : "−"}{ms(Math.abs(d)).replace(" ms", "")} ms</span>
                </Link>
              );
            })}
          </div>
        )}
        {waiting.length > 0 && <span className="meta">Noch zu wenige Nächte: {waiting.map((x) => `${x.h.label} (${x.c.nWith} von ${MIN_NIGHTS})`).join(", ")}.</span>}
      </section>
      )}

      {abschnitte.zeigt("monat") && data && (() => {
        // Dein Monat (Konzept Bündeln, Baustein 6): nur was sich deutlich verändert hat, je ein Satz mit Link
        const dm = deinMonat(data, today, (k) => habits.find((h) => h.key === k)?.label ?? k);
        return <DeinMonatKarte today={today} monat={dm.monat} vormonat={dm.vormonat} zeilen={dm.zeilen} />;
      })()}

      {abschnitte.zeigt("muster") && (more.length > 0 || signsShown) && (
        <section className="card">
          <span className="eyebrow">Weitere Muster</span>
          {signsShown && (
            <div className="pattern-block">
              <span className="eyebrow pattern-title">Anzeichen wie rauer Hals oder verstopfte Nase</span>
              <ZusammenhangListe a={signsShown} mit="mit Anzeichen" start="Anzeichen trägst du im Tagebuch ein. Krankheitstage zählen nicht mit." leer={`Bei ${signsShown.eventDays} Tagen mit Anzeichen zeigt sich bisher kein deutliches Muster.`} />
            </div>
          )}
          {more.map((p) => (
            <div key={p.key} className="pattern-block">
              <span className="eyebrow pattern-title">{p.title}</span>
              <span className={p.ready ? "pattern-text" : "meta"}>{p.ready ? p.text : p.need}</span>
              {p.ready && (
                <Details id={`muster.${p.key}`} label="Balken und Grundlage">
              {p.bars.length > 0 && (
                <div className="pattern-bars">
                  {(() => {
                    const max = Math.max(...p.bars.map((b) => Math.abs(b.value)), 1);
                    return p.bars.map((b) => (
                      <div key={b.label} className="pattern-bar">
                        <span className="meta">{b.label}</span>
                        <span className="pattern-track"><span className={b.highlight ? "pattern-fill pattern-hi" : "pattern-fill"} style={{ width: `${(Math.abs(b.value) / max) * 100}%` }} /></span>
                        <strong>{b.display}</strong>
                      </div>
                    ));
                  })()}
                </div>
              )}
              {<span className="meta">Grundlage: {p.basis}. Ein Zusammenhang, kein Beweis.</span>}
                </Details>
              )}
            </div>
          ))}
        </section>
      )}

      <section className="card settings-card" aria-label="Themen">
        {feat.medikamente && <Row label="Medikamente" note={regular.length || meds.length ? `${meds.length} aktiv${intake && intake.total ? ` · ${intake.done} von ${intake.total} heute` : ""}` : undefined} href="/gesundheit?t=med" />}
        {(feat.krankheit || feat.verletzung) && <Row label="Krank & verletzt" note={illness ? ILLNESSES.find((x) => x.key === illness.kind)?.label : injuries[0] ? SPOTS[injuries[0].spot]?.label : undefined} href="/gesundheit?t=krankverl" />}
        <Row label="Körper" note={letztesGewicht ? kg(letztesGewicht.wert) : undefined} href="/gesundheit?t=koerper" />
        <Row label="Werte über die Zeit" note="HRV, Schlaf, Ruhepuls, Stress und mehr" href="/verlauf" />
        <Row label="Begriffe" note="HRV, Body Battery, Ruhepuls und mehr, kurz erklärt" href="/begriffe" />
      </section>
    </>
  );
}
