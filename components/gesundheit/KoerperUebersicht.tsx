"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { loadInsightData, loadMusterExtra } from "@/lib/insightData";
import { phaseBand } from "@/lib/cycle";
import { PHASES } from "@/lib/cycle";
import { useFeatures } from "@/lib/prefs";
import { useRefresh } from "@/lib/refresh";
import { zeitraum, type Zeitraum } from "@/lib/zeitraum";
import SpanSwitch from "@/components/ui/SpanSwitch";
import Zeitstrahl, { type Spur } from "@/components/gesundheit/Zeitstrahl";
import type { Data } from "@/lib/insights";
import type { MusterExtra } from "@/lib/muster";

// Gesundheit › Körper, oben: Gewicht, Bauchumfang und Zucken oder Krampf auf einer Zeitachse mit dem Zyklusband.
// Gewicht nur als Trend. Ohne Werte im Zeitraum bleibt der Block weg.
const SPANNEN: Zeitraum[] = ["30T", "3M"];
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const tagKurz = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
const de1 = (v: number) => v.toLocaleString("de-DE", { maximumFractionDigits: 1 });

export default function KoerperUebersicht() {
  const feat = useFeatures();
  const [rows, setRows] = useState<{ day: string; weight_kg: number | null; waist_cm: number | null }[]>([]);
  const [extra, setExtra] = useState<MusterExtra | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [span, setSpan] = useState<Zeitraum>("30T");
  const [wahl, setWahl] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useRefresh(() => setTick((t) => t + 1));
  const today = isoDay();

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.from("body_measurements").select("day, weight_kg, waist_cm").gte("day", isoDay(daysAgo(95))).order("day").then(({ data: d }) =>
      setRows(((d ?? []) as { day: string; weight_kg: number | string | null; waist_cm: number | string | null }[]).map((r) => ({ day: r.day, weight_kg: r.weight_kg === null ? null : Number(r.weight_kg), waist_cm: r.waist_cm === null ? null : Number(r.waist_cm) }))),
    );
    loadMusterExtra().then(setExtra).catch(() => undefined);
  }, [tick]);
  useEffect(() => {
    if (feat.zyklus) loadInsightData().then(setData).catch(() => undefined);
  }, [feat.zyklus]);

  const tage = useMemo(() => {
    const n = zeitraum(span).days;
    return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
  }, [span, today]);
  const phasen = useMemo(() => (feat.zyklus && data ? phaseBand(tage, data.diary) : null), [feat.zyklus, data, tage]);

  const gewicht = rows.filter((r) => r.weight_kg !== null && r.day >= tage[0]).map((r) => ({ day: r.day, wert: r.weight_kg as number }));
  const umfang = rows.filter((r) => r.waist_cm !== null && r.day >= tage[0]).map((r) => ({ day: r.day, wert: r.waist_cm as number }));
  const zucken = feat.muskeln ? [...new Set((extra?.muscle ?? []).filter((m) => m.intensity >= 1 && m.day >= tage[0]).map((m) => m.day))] : [];
  const spuren: Spur[] = [];
  if (zucken.length) spuren.push({ key: "zucken", label: "Zucken", art: "punkte", farbe: "var(--warn)", punkte: zucken.map((d) => ({ day: d, voll: true })) });
  if (gewicht.length > 1) spuren.push({ key: "gewicht", label: "Gewicht", art: "linie", farbe: "var(--sleep)", werte: gewicht });
  if (umfang.length > 1) spuren.push({ key: "umfang", label: "Bauchumfang", art: "linie", farbe: "var(--text-2)", werte: umfang });
  if (!spuren.length) return null;

  const teile = [
    zucken.length ? `Zucken oder Krampf an ${zucken.length} ${zucken.length === 1 ? "Tag" : "Tagen"}` : "",
    gewicht.length > 1 ? `Gewicht ${Math.abs(gewicht[gewicht.length - 1].wert - gewicht[0].wert) < 0.5 ? "stabil" : gewicht[gewicht.length - 1].wert > gewicht[0].wert ? "etwas höher" : "etwas niedriger"}` : "",
  ].filter(Boolean);
  const tagText = (d: string) => {
    const t = [tagKurz(d)];
    const ph = phasen?.[tage.indexOf(d)];
    if (ph) t.push(PHASES[ph].label);
    const g = rows.find((r) => r.day === d);
    if (g?.weight_kg != null) t.push(`${de1(g.weight_kg)} kg`);
    if (g?.waist_cm != null) t.push(`${de1(g.waist_cm)} cm`);
    if (zucken.includes(d)) t.push("Zucken oder Krampf");
    return t.join(" · ");
  };

  return (
    <>
      <SpanSwitch value={span} onChange={(z) => { setSpan(z); setWahl(null); }} options={SPANNEN} />
      <section className="card">
        <h2 className="card-title-lg">{teile.length ? teile.join(", ") + "." : "Dein Körper im Verlauf."}</h2>
        <Zeitstrahl tage={tage} phasen={phasen && phasen.some((p) => p) ? phasen : null} spuren={spuren} gewaehlt={wahl} onWahl={(d) => setWahl(d === wahl ? null : d)} beschreibung={`Zeitstrahl: ${spuren.map((s) => s.label).join(", ")}`} />
        <p className="zs-tag" aria-live="polite">{wahl ? tagText(wahl) : ""}</p>
      </section>
    </>
  );
}
