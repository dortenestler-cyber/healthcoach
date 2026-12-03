"use client";

import { markAutoRows } from "@/lib/insights";
import { useRefresh } from "@/lib/refresh";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { METRICS, OPTIONAL_METRICS, syncGarmin, type Activity, type Daily, type MetricKey } from "@/lib/garmin";
import { sickDays } from "@/lib/baseline";
import { DEFAULT_HABITS, loadHabits, type Habit } from "@/lib/habits";
import DieserMonat from "@/components/wert/DieserMonat";
import { useRouter } from "next/navigation";
import ChipWahl from "@/components/ui/ChipWahl";
import DetailTitel from "@/components/heute/DetailTitel";
import MesswertKopf from "@/components/verlauf/MesswertKopf";
import VerlaufDetail, { HISTORY, metricTone } from "@/components/verlauf/VerlaufDetail";
import VerlaufGroup, { GROUPS, groupOfMetric, type GroupKey } from "@/components/verlauf/VerlaufGroup";
import { spanOf, type Span } from "@/lib/verlauf";
import SpanSwitch from "@/components/ui/SpanSwitch";
import { STANDARD } from "@/lib/zeitraum";
import type { Diary } from "@/lib/insights";
import { loadGarminCycles, mergeGarminCycles } from "@/lib/garminZyklus";

// Verlauf: vier Gruppen mit kleinen Charts (Sammelliste Punkt 16), Tippen öffnet die Detailansicht eines Werts:
// Zeitraum T · W · M · 6M · J, persönlicher Bereich als Band, Zyklusphasen, Vergleich nach Zyklusphase und Highlights. Ab 6M Wochenmittel.
// Mit ?m=<Wert> öffnet die Seite direkt die Detailansicht (Links von Heute, Zyklus usw.).
// mode „uebersicht“: Gruppen, Tippen öffnet /wert/<Wert>. „wert“: ein Wert als eigene Seite (Wert-Seite, Konzept Bündeln Baustein 3).
// „eingebettet“: unter einer Detailseite mit Ring (Schlaf, Stress, Belastung), ohne Seitenkopf.
export default function VerlaufView({ initial, mode = "uebersicht" }: { initial: string | null; mode?: "uebersicht" | "wert" | "eingebettet" }) {
  const router = useRouter();
  const start = initial && initial in METRICS ? (initial as MetricKey) : null;
  const [metric, setMetric] = useState<MetricKey | null>(start);
  const [group, setGroup] = useState<GroupKey>(start ? groupOfMetric(start) : "herz");
  const [span, setSpan] = useState<Span>("30T");
  const [rows, setRows] = useState<Daily[]>([]);
  const [diary, setDiary] = useState<Diary[]>([]);
  const [acts, setActs] = useState<Activity[]>([]);
  const [sick, setSick] = useState<Set<string>>(new Set());
  const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const need = Math.max(spanOf(span).days, HISTORY) + 31; // plus 30 Tage für den Bereich am Anfang
  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const from = isoDay(daysAgo(need - 1));
    const diaryFrom = isoDay(daysAgo(need + 60));
    const [g, d, gc, a, il, hb] = await Promise.all([
      sb.from("garmin_daily").select("*").gte("day", from).order("day"),
      sb.from("diary_entries").select("*").gte("day", diaryFrom).order("day"),
      loadGarminCycles(sb, diaryFrom),
      sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, distance_m, avg_hr, max_hr, training_load, sport_override, sport_label").gte("start_local", from),
      sb.from("illnesses").select("started_on, ended_on").or(`ended_on.is.null,ended_on.gte.${from}`),
      loadHabits(sb),
    ]);
    if (g.error) {
      setError("Verlauf konnte nicht geladen werden: " + g.error.message);
      return;
    }
    setRows((g.data ?? []) as Daily[]);
    setActs((a.data ?? []) as Activity[]);
    setSick(sickDays((il.data ?? []) as { started_on: string; ended_on: string | null }[], isoDay()));
    setHabits(hb);
    setDiary(mergeGarminCycles(markAutoRows(((d.data ?? []) as (Diary & { manual?: boolean })[]).map((e) => ({ ...e, symptoms: e.symptoms ?? {}, influences: e.influences ?? [] }))), gc));
  }, [need]);

  useEffect(() => {
    load();
  }, [load]);
  useRefresh(load);

  const loadYear = async () => {
    setBusy(true);
    setError("");
    // In Stücken zu 90 Tagen, damit keine Abfrage zu lange dauert
    for (const offset of [0, 90, 180, 270]) {
      const res = await syncGarmin(offset === 270 ? 95 : 90, offset);
      if (!res.ok) {
        setError("Laden hat nicht geklappt: " + res.error);
        break;
      }
    }
    setBusy(false);
    load();
  };

  // Werte ohne Daten (z. B. Atemfrequenz, Schritte im Alltag) nur zeigen, wenn es sie gibt
  const available = (list: MetricKey[]) => list.filter((k) => !OPTIONAL_METRICS.includes(k) || metric === k || rows.some((r) => METRICS[k].value(r) !== null));

  const oldest = rows[0]?.day;
  const missingHistory = spanOf(span).days > 30 && (!oldest || oldest > isoDay(daysAgo(spanOf(span).days - 8)));

  const ctx = { diary, sick };
  if (mode !== "uebersicht" && metric) {
    return (
      <>
        {mode === "wert" ? (
          <>
            <DetailTitel title={METRICS[metric].label} back="/verlauf" backLabel="Alle Werte" />
            <MesswertKopf metric={metric} rows={rows} diary={diary} sick={sick} today={isoDay()} tone={metricTone(metric)} />
          </>
        ) : (
          <h2 className="sec-title" id="verlauf">{METRICS[metric].label} über die Zeit</h2>
        )}
        {error && <p className="alert" role="alert">{error}</p>}
        <SpanSwitch value={span} onChange={setSpan} options={["heute", ...STANDARD]} />
        <VerlaufDetail metric={metric} span={span} rows={rows} diary={diary} acts={acts} sick={sick} habits={habits} />
        <DieserMonat metric={metric} rows={rows} ctx={ctx} today={isoDay()} />
        {missingHistory && (
          <section className="card">
            <h2>Ältere Daten fehlen</h2>
            <p>Bisher sind nur die letzten Wochen geladen. Willst du ein ganzes Jahr von Garmin holen? Das dauert etwa eine Minute.</p>
            <button type="button" className="btn btn-dark" disabled={busy} onClick={loadYear}>
              {busy ? "Lädt …" : "Ein Jahr laden"}
            </button>
          </section>
        )}
      </>
    );
  }

  return (
    <>
      <DetailTitel title="Verlauf" back="/" backLabel="Heute" />
      {error && <p className="alert" role="alert">{error}</p>}

      <ChipWahl
        label="Gruppe"
        optionen={GROUPS.map((g) => ({ key: g.key, label: g.label }))}
        gewaehlt={metric ? [] : [group]}
        onChange={(k) => {
          if (!k[0]) return;
          setGroup(k[0] as GroupKey);
          setMetric(null);
        }}
      />

      <SpanSwitch value={span} onChange={setSpan} options={["heute", ...STANDARD]} />

      <VerlaufGroup group={group} span={span} rows={rows} diary={diary} sick={sick} metrics={available(GROUPS.find((g) => g.key === group)!.metrics)} onOpen={(k) => router.push(`/wert/${k}`)} />

      {missingHistory && (
        <section className="card">
          <h2>Ältere Daten fehlen</h2>
          <p>Bisher sind nur die letzten Wochen geladen. Willst du ein ganzes Jahr von Garmin holen? Das dauert etwa eine Minute.</p>
          <button type="button" className="btn btn-dark" disabled={busy} onClick={loadYear}>
            {busy ? "Lädt …" : "Ein Jahr laden"}
          </button>
        </section>
      )}
    </>
  );
}
