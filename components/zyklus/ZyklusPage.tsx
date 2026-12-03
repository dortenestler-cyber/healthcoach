"use client";

import { markAutoRows } from "@/lib/insights";
import { useRefresh } from "@/lib/refresh";
import { useCallback, useEffect, useState } from "react";
import { loadOvulation, withOvulation } from "@/lib/ovulation";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import ZyklusView from "@/components/zyklus/ZyklusView";
import PeriodBackfill from "@/components/zyklus/PeriodBackfill";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { loadInsightData, peekInsightData, loadMusterExtra } from "@/lib/insightData";
import type { MusterExtra } from "@/lib/muster";
import type { Data, Diary } from "@/lib/insights";
import { useFeatures } from "@/lib/prefs";
import { loadGarminCycles, mergeGarminCycles } from "@/lib/garminZyklus";

// Zuletzt geladene Werte: beim Seitenwechsel sofort zeigen, im Hintergrund neu laden
let zwischen: { longDiary: Diary[]; flashes: string[]; extra: MusterExtra | null } | null = null;

// Lädt die Daten für die Seite Zyklus: 6 Monate Werte, zwei Jahre Tagebuch, 12 Wochen Hitzewallungen.
// Unten: vergangene Perioden nachtragen (früher im Tagebuch).
export default function ZyklusPage() {
  const [data, setData] = useState<Data | null>(() => peekInsightData());
  const [longDiary, setLongDiary] = useState<Diary[] | null>(() => zwischen?.longDiary ?? null);
  const [flashes, setFlashes] = useState<string[]>(() => zwischen?.flashes ?? []);
  const [extra, setExtra] = useState<MusterExtra | null>(() => zwischen?.extra ?? null);
  const [error, setError] = useState("");
  const feat = useFeatures();

  const load = useCallback(() => {
    const sb = supabase();
    if (!sb) return;
    Promise.all([
      loadInsightData(),
      sb.from("diary_entries").select("*").gte("day", isoDay(daysAgo(760))).order("day"),
      sb.from("hot_flashes").select("at").gte("at", daysAgo(90).toISOString()),
      loadGarminCycles(sb, isoDay(daysAgo(760))),
      loadMusterExtra(),
      loadOvulation(sb, isoDay(daysAgo(760))),
    ])
      .then(([d, diary, f, gc, x, ov]) => {
        setExtra(x);
        if (diary.error) throw new Error(diary.error.message);
        setData(d);
        const lang = withOvulation(mergeGarminCycles(markAutoRows(((diary.data ?? []) as (Diary & { manual?: boolean })[]).map((e) => ({ ...e, symptoms: e.symptoms ?? {}, influences: e.influences ?? [] }))), gc), ov);
        const fl = ((f.data ?? []) as { at: string }[]).map((r) => r.at);
        setLongDiary(lang);
        setFlashes(fl);
        zwischen = { longDiary: lang, flashes: fl, extra: x };
      })
      .catch((e) => setError("Daten konnten nicht geladen werden: " + (e instanceof Error ? e.message : String(e))));
  }, []);

  useRefresh(load);
  useEffect(() => {
    load();
  }, [load]);

  // Link auf #perioden (Tagebuch, „Perioden nachtragen“): nach dem Laden hinscrollen
  const [ziel, setZiel] = useState(false);
  useEffect(() => {
    const pruefen = () => {
      if (window.location.hash === "#perioden") setZiel(true);
    };
    pruefen();
    window.addEventListener("hashchange", pruefen);
    return () => window.removeEventListener("hashchange", pruefen);
  }, []);
  useEffect(() => {
    if (!ziel || !data || !longDiary) return;
    setTimeout(() => document.getElementById("perioden")?.scrollIntoView(), 50);
    setZiel(false);
  }, [ziel, data, longDiary]);

  if (!feat.zyklus) {
    return (
      <>
        <PageHead title="Zyklus" tone="zyklus" />
        <section className="card">
          <p>Der Bereich Zyklus ist ausgeblendet.</p>
          <Link href="/einstellungen/funktionen" className="btn btn-dark">Unter Funktionen einschalten</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHead title="Zyklus" tone="zyklus" kalender="zyklus" />
      {error && <p className="alert" role="alert">{error}</p>}
      {!error && (!data || !longDiary) && <section className="card rosette-karte rosette-platzhalter" aria-busy="true" aria-label="Zyklus lädt"><div className="rosette" /></section>}
      {data && longDiary && <ZyklusView today={isoDay()} data={data} longDiary={longDiary} flashes={flashes} showFlashes={feat.perimenopause} extra={feat.muskeln ? extra : null} onChanged={load} />}
      {feat.zyklus && <PeriodBackfill onChanged={load} />}
    </>
  );
}
