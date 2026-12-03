"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { ILLNESSES, SPOTS, type Illness, type Injury } from "@/lib/health";
import { loadInsightData } from "@/lib/insightData";
import { phaseBand } from "@/lib/cycle";
import { useFeatures } from "@/lib/prefs";
import { useRefresh } from "@/lib/refresh";
import { zeitraum, type Zeitraum } from "@/lib/zeitraum";
import SpanSwitch from "@/components/ui/SpanSwitch";
import Zeitstrahl, { type Spur } from "@/components/gesundheit/Zeitstrahl";
import type { Data } from "@/lib/insights";

// Gesundheit › Krank & verletzt, oben: Zeitstrahl aller Krankheiten und Verletzungen. Die Körperkarte steht in InjurySection,
// sobald eine Verletzung läuft. Ohne Einträge im Zeitraum bleibt alles weg.
const SPANNEN: Zeitraum[] = ["30T", "3M", "6M", "1J"];
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const kurz = (n: string) => (n.length > 12 ? n.slice(0, 11) + "…" : n);
const tagKurz = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });

export default function KrankUebersicht() {
  const feat = useFeatures();
  const [ill, setIll] = useState<Illness[]>([]);
  const [inj, setInj] = useState<Injury[]>([]);
  const [data, setData] = useState<Data | null>(null);
  const [span, setSpan] = useState<Zeitraum>("3M");
  const [wahl, setWahl] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useRefresh(() => setTick((t) => t + 1));
  const today = isoDay();

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    const von = isoDay(daysAgo(370));
    Promise.all([
      sb.from("illnesses").select("*").or(`ended_on.is.null,ended_on.gte.${von}`),
      sb.from("injuries").select("*").or(`ended_on.is.null,ended_on.gte.${von}`),
    ]).then(([i, v]) => {
      setIll((i.data ?? []) as Illness[]);
      setInj((v.data ?? []) as Injury[]);
    });
  }, [tick]);
  useEffect(() => {
    if (feat.zyklus) loadInsightData().then(setData).catch(() => undefined);
  }, [feat.zyklus]);

  const tage = useMemo(() => {
    const n = zeitraum(span).days;
    return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
  }, [span, today]);
  const phasen = useMemo(() => (feat.zyklus && data ? phaseBand(tage, data.diary) : null), [feat.zyklus, data, tage]);

  const im = (x: { started_on: string; ended_on: string | null }) => x.started_on <= today && (x.ended_on ?? today) >= tage[0];
  const spuren: Spur[] = [
    ...(feat.krankheit ? ill.filter(im).map((x): Spur => ({ key: x.id, label: kurz(ILLNESSES.find((k) => k.key === x.kind)?.label ?? x.label), art: "balken", balken: [{ von: x.started_on, bis: x.ended_on ?? today, farbe: "var(--warn)" }] })) : []),
    ...(feat.verletzung ? inj.filter(im).map((x): Spur => ({ key: x.id, label: kurz(SPOTS[x.spot]?.label ?? x.spot), art: "balken", balken: [{ von: x.started_on, bis: x.ended_on ?? today, farbe: "var(--training)" }] })) : []),
  ];
  const krankTage = new Set(ill.filter(im).flatMap((x) => tage.filter((d) => d >= x.started_on && d <= (x.ended_on ?? today)))).size;
  const titel = [ill.filter(im).length ? `Krank an ${krankTage} ${krankTage === 1 ? "Tag" : "Tagen"}` : "", inj.filter(im).length ? `${inj.filter(im).length} ${inj.filter(im).length === 1 ? "Verletzung" : "Verletzungen"}` : ""].filter(Boolean).join(", ") + ".";
  const tagText = (d: string) => {
    const t = [tagKurz(d)];
    for (const x of ill) if (x.started_on <= d && (x.ended_on ?? today) >= d) t.push(ILLNESSES.find((k) => k.key === x.kind)?.label ?? x.label);
    for (const x of inj) if (x.started_on <= d && (x.ended_on ?? today) >= d) t.push(SPOTS[x.spot]?.label ?? x.spot);
    return t.join(" · ");
  };

  return (
    <>
      {spuren.length > 0 && (
        <>
          <SpanSwitch value={span} onChange={(z) => { setSpan(z); setWahl(null); }} options={SPANNEN} />
          <section className="card">
            <h2 className="card-title-lg">{titel}</h2>
            <Zeitstrahl tage={tage} phasen={phasen && phasen.some((p) => p) ? phasen : null} spuren={spuren} gewaehlt={wahl} onWahl={(d) => setWahl(d === wahl ? null : d)} beschreibung={`Zeitstrahl von Krankheiten und Verletzungen: ${spuren.map((s) => s.label).join(", ")}`} />
            <p className="zs-tag" aria-live="polite">{wahl ? tagText(wahl) : ""}</p>
          </section>
        </>
      )}
    </>
  );
}
