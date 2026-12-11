"use client";

import Link from "next/link";
import { useRefresh } from "@/lib/refresh";
import { useCallback, useEffect, useState } from "react";
import TwoCol from "@/components/ui/TwoCol";
import PageHead from "@/components/PageHead";
import { useFeatures } from "@/lib/prefs";
import TargetSection from "@/components/training/TargetSection";
import WeekLoadCard from "@/components/training/WeekLoadCard";
import RatioCard from "@/components/training/RatioCard";
import BelastungZeitCard from "@/components/training/BelastungZeitCard";
import CardioFokusCard from "@/components/training/CardioFokusCard";
import { WochenZielCard, FitnessFormCard, JahresvergleichCard, NutzenCard, ZonenTrendCard } from "@/components/training/FormKarten";
import HabitCard from "@/components/training/HabitCard";
import { isoDay } from "@/lib/dates";
import { loadInsightData, peekInsightData } from "@/lib/insightData";
import { firstAlltagDay, type Data } from "@/lib/insights";
import CalendarSection from "@/components/training/CalendarSection";
import InsightsSection from "@/components/training/InsightsSection";
import AlleAktivitaeten from "@/components/training/AlleAktivitaeten";
import HeuteKarte from "@/components/training/HeuteKarte";
import Tagesblatt from "@/components/tag/Tagesblatt";
import PlanBlatt from "@/components/tag/PlanBlatt";
import EditSheet from "@/components/ui/EditSheet";
import { longDate } from "@/lib/dates";
import { announceNewData } from "@/lib/refresh";
import SportIcon from "@/components/ui/SportIcon";
import { useAbschnitte } from "@/components/ui/Pille";
import { fromIso, SPORTS } from "@/lib/training";
import { SPORT_SEITEN } from "@/lib/sportSeiten";
import Icon from "@/components/ui/Icon";

// Training (Konzept docs/konzept-einfach.md, Paket 4): zwei Reiter statt sechs.
// Übersicht: Heute-Karte · Diese Woche (Streifen, Tipp öffnet das Tagesblatt) · Aktionen · Zuletzt · Sportarten.
// Auswertung: Verhältnis · Ziel · Verlauf · Woche · Insights, per Abschnitts-Pillen ein- und ausblendbar.
// Karate, Kettlebell und Bouldern haben eigene Seiten (/training/karate usw.).
const TABS: [string, string][] = [
  ["uebersicht", "Übersicht"],
  ["auswertung", "Auswertung"],
];
// Alte Adressen (?t=kalender, ?t=insights) zeigen auf den passenden Reiter
const ALT: Record<string, string> = { kalender: "uebersicht", insights: "auswertung", auswertung: "auswertung", uebersicht: "uebersicht" };

export default function TrainingView({ initial }: { initial: string }) {
  const [tab, setTab] = useState(ALT[initial] ?? "uebersicht");
  useEffect(() => {
    if (ALT[initial]) setTab(ALT[initial]);
  }, [initial]);
  const feat = useFeatures();
  const [data, setData] = useState<Data | null>(() => peekInsightData());
  const [error, setError] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [planen, setPlanen] = useState(false);
  // Last mit Alltag (Standard) oder nur Training wie bei Garmin; merkt sich die Wahl auf diesem Gerät
  const [alltag, setAlltagState] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem("hc-last-alltag") === "0") setAlltagState(false);
    } catch {
      // ohne Speicher bleibt der Standard
    }
  }, []);
  const setAlltag = (v: boolean) => {
    setAlltagState(v);
    try {
      localStorage.setItem("hc-last-alltag", v ? "1" : "0");
    } catch {
      // egal
    }
  };
  const hasAlltag = !!data && firstAlltagDay(data.daily) !== null;
  const withAlltag = hasAlltag && alltag;

  const loadData = useCallback(() => {
    loadInsightData()
      .then(setData)
      .catch((e) => setError("Daten konnten nicht geladen werden: " + (e instanceof Error ? e.message : String(e))));
  }, []);
  useEffect(() => {
    loadData();
  }, [loadData]);
  useRefresh(loadData);

  const abschnitte = useAbschnitte("training.auswertung", [
    ["ziel", "Ziel"],
    ["verlauf", "Verlauf"],
    ["woche", "Woche"],
    ["insights", "Insights"],
  ]);

  const alltagSchalter = hasAlltag && (
    <div className="segmented" role="group" aria-label="Welche Belastung zählt">
      <button type="button" aria-pressed={alltag} onClick={() => setAlltag(true)}>
        Mit Alltag
      </button>
      <button type="button" aria-pressed={!alltag} onClick={() => setAlltag(false)}>
        Nur Training
      </button>
    </div>
  );

  // Sportarten mit eigener Seite, nur eingeschaltete Funktionen
  const sportarten = SPORT_SEITEN.filter((s) => feat[s.feature]);

  return (
    <>
      <PageHead title="Training" tone="training" kalender="training" />
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="segmented segmented-tabs" role="group" aria-label="Bereich">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>

      {tab === "uebersicht" && (
        <>
          <HeuteKarte onEintragen={() => setTag(isoDay())} />
          <CalendarSection data={data} kompakt woche onTag={setTag} />
          <section className="card aktionen" aria-label="Aktionen">
            <button type="button" className="card-row aktion-zeile" onClick={() => setPlanen(true)}>
              <b>Training einplanen</b>
              <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
            </button>
            <button type="button" className="card-row aktion-zeile" onClick={() => setTag(isoDay())}>
              <b>Gleich eintragen</b>
              <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
            </button>
            <Link href="/training/kraft" className="card-row aktion-zeile">
              <b>Krafttraining loggen</b>
              <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
            </Link>
            <Link href="/training/plan" className="card-row aktion-zeile">
              <b>Plan und Vorlagen</b>
              <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
            </Link>
          </section>
          <AlleAktivitaeten kurz />
          {sportarten.length > 0 && (
            <section className="card" aria-label="Deine Sportarten">
              <h2>Deine Sportarten</h2>
              <div className="sport-kacheln">
                {sportarten.map((s) => (
                  <Link key={s.slug} href={`/training/${s.slug}`} className="sport-kachel">
                    <span className="today-act-icon is-training" aria-hidden="true">
                      <SportIcon sport={s.sport} size={20} />
                    </span>
                    <span className="sport-kachel-name">{SPORTS[s.sport].label}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          <EditSheet title={tag ? (tag === isoDay() ? "Heute" : longDate(fromIso(tag))) : "Tag"} open={!!tag} onClose={() => setTag(null)} instant>
            {tag && (
              <Tagesblatt
                key={tag}
                day={tag}
                data={data}
                bare
                kompakt
                onChanged={() => {
                  loadData();
                  announceNewData();
                }}
              />
            )}
          </EditSheet>
          <PlanBlatt open={planen} day={isoDay()} session={null} onClose={() => setPlanen(false)} onSaved={announceNewData} />
        </>
      )}

      {tab === "auswertung" && (
        <>
          {alltagSchalter}
          {data && <RatioCard today={isoDay()} data={data} alltag={withAlltag} />}
          {abschnitte.zeile}
          <TwoCol
            left={
              <>
                {abschnitte.zeigt("ziel") && feat.tagesziel && data && <TargetSection data={data} />}
                {abschnitte.zeigt("verlauf") && data && <BelastungZeitCard today={isoDay()} data={data} alltag={withAlltag} />}
                {abschnitte.zeigt("verlauf") && data && <FitnessFormCard today={isoDay()} data={data} alltag={withAlltag} />}
                {abschnitte.zeigt("verlauf") && data && <WochenZielCard today={isoDay()} data={data} alltag={withAlltag} />}
                {abschnitte.zeigt("verlauf") && data && <ZonenTrendCard today={isoDay()} data={data} />}
                {abschnitte.zeigt("verlauf") && <JahresvergleichCard today={isoDay()} />}
              </>
            }
            right={
              <>
                {abschnitte.zeigt("woche") && <WeekLoadCard data={data} alltag={withAlltag} />}
                {abschnitte.zeigt("woche") && data && <CardioFokusCard today={isoDay()} data={data} />}
                {abschnitte.zeigt("woche") && data && <NutzenCard data={data} />}
                {abschnitte.zeigt("woche") && data && <HabitCard today={isoDay()} data={data} />}
              </>
            }
          />
          {abschnitte.zeigt("insights") && <InsightsSection data={data} />}
        </>
      )}
    </>
  );
}
