"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { check, groupsFor, shortName, slotLabel, uncheck, type Item } from "@/lib/intakes";
import { takenOn, type Intake, type Medication } from "@/lib/health";
import { loadInsightData } from "@/lib/insightData";
import { phaseBand } from "@/lib/cycle";
import { useFeatures } from "@/lib/prefs";
import { useRefresh } from "@/lib/refresh";
import { zeitraum, type Zeitraum } from "@/lib/zeitraum";
import SpanSwitch from "@/components/ui/SpanSwitch";
import Zeitstrahl, { type Spur } from "@/components/gesundheit/Zeitstrahl";
import EinnahmenRosette from "@/components/gesundheit/EinnahmenRosette";
import type { Data } from "@/lib/insights";

// Gesundheit › Medikamente, oben: Mini-Rosette mit den Einnahmen von heute, Zeilen zum Abhaken und der Zeitstrahl je Mittel.
const SPANNEN: Zeitraum[] = ["7T", "30T", "3M"];
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const kurz = (n: string) => (n.length > 12 ? n.slice(0, 11) + "…" : n);
type Row = Intake;

export default function MedsUebersicht({ meds }: { meds: Medication[] }) {
  const feat = useFeatures();
  const [rows, setRows] = useState<Row[]>([]);
  const [data, setData] = useState<Data | null>(null);
  const [span, setSpan] = useState<Zeitraum>("30T");
  const [wahl, setWahl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const today = isoDay();
  const [tick, setTick] = useState(0);
  useRefresh(() => setTick((t) => t + 1));

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data: d, error: e } = await sb.from("medication_intakes").select("id, medication_id, at, as_needed, slot, day").gte("day", isoDay(daysAgo(92)));
    if (e) setError("Einnahmen konnten nicht geladen werden: " + e.message);
    setRows((d ?? []) as Row[]);
  }, []);
  useEffect(() => {
    load();
  }, [load, tick]);
  useEffect(() => {
    if (feat.zyklus) loadInsightData().then(setData).catch(() => undefined);
  }, [feat.zyklus]);

  const heute = useMemo(() => groupsFor(meds, rows.filter((r) => r.day === today), today).flatMap((g) => g.items), [meds, rows, today]);
  const regular = meds.filter((m) => takenOn(m, today) && m.regular);
  const plan = regular.length;
  const done = heute.filter((i) => i.done).length;

  const toggle = async (i: Item) => {
    const sb = supabase();
    if (!sb) return;
    const msg = i.done ? await uncheck(sb, [i]) : await check(sb, today, [i]);
    setError(msg ? "Das hat nicht geklappt: " + msg : "");
    load();
  };

  const tage = useMemo(() => {
    const n = zeitraum(span).days;
    return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
  }, [span, today]);
  const phasen = useMemo(() => (feat.zyklus && data ? phaseBand(tage, data.diary) : null), [feat.zyklus, data, tage]);
  const tageMit = (id: string, needed: boolean) => new Set(rows.filter((r) => r.medication_id === id && r.as_needed === needed).map((r) => r.day));

  const spuren: Spur[] = [];
  for (const m of regular) {
    const mit = tageMit(m.id, false);
    const start = (m as Medication & { created_at?: string }).created_at?.slice(0, 10) ?? "";
    spuren.push({ key: m.id, label: kurz(shortName(m.name)), art: "punkte", farbe: "var(--recovery)", punkte: tage.filter((d) => d >= start && (d < today || mit.has(d))).map((d) => ({ day: d, voll: mit.has(d) })) });
  }
  for (const m of meds.filter((x) => x.active && x.as_needed)) {
    const mit = tageMit(m.id, true);
    const punkte = tage.filter((d) => mit.has(d)).map((d) => ({ day: d, voll: true }));
    if (punkte.length) spuren.push({ key: m.id + "b", label: kurz(shortName(m.name)) + " Bedarf", art: "punkte", farbe: "var(--warn)", punkte });
  }

  const vergangen = tage.filter((d) => d < today);
  const voll = vergangen.filter((d) => regular.length > 0 && regular.every((m) => tageMit(m.id, false).has(d))).length;
  const rosetteTage = Array.from({ length: 28 }, (_, i) => {
    const d = addDays(today, i - 27);
    if (!plan) return null;
    if (d === today) return heute.length ? done / heute.length : null;
    return Math.min(1, regular.filter((m) => tageMit(m.id, false).has(d)).length / plan);
  });
  const tagText = (d: string) => {
    const w = new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
    const genommen = spuren.filter((s) => s.art === "punkte" && s.punkte.some((p) => p.day === d && p.voll)).map((s) => s.label);
    return `${w} · ${genommen.length ? genommen.join(", ") : "nichts eingetragen"}`;
  };

  if (!plan && !spuren.length) return null;
  return (
    <>
      {error && <p className="alert" role="alert">{error}</p>}
      {heute.length > 0 && (
        <>
          <EinnahmenRosette tage={rosetteTage} zahl={`${done}/${heute.length}`} wort="heute" anteil={done / heute.length} />
          <p className="gz-satz">{done === heute.length ? "Alle Einnahmen heute erledigt." : `Noch ${heute.length - done} offen: ${heute.filter((i) => !i.done).map((i) => shortName(i.med.name)).join(", ")}.`}</p>
          <section className="card">
            <span className="eyebrow">Heute</span>
            <div className="factor-table tone-neutral">
              {heute.map((i) => (
                <button key={i.key} type="button" className="factor-line gz-zeile" aria-pressed={i.done} onClick={() => toggle(i)}>
                  <span className="factor-name">{shortName(i.med.name)}</span>
                  <span className="factor-word">{slotLabel(i.slot)}</span>
                  <span className="factor-value" aria-hidden="true">{i.done ? "✓" : "○"}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      {spuren.length > 0 && (
        <>
          <h2 className="gz-titel">Einnahmen über die Zeit</h2>
          <SpanSwitch value={span} onChange={(z) => { setSpan(z); setWahl(null); }} options={SPANNEN} />
          <section className="card">
            <h2 className="card-title-lg">{vergangen.length && plan ? `Alle Einnahmen an ${voll} von ${vergangen.length} Tagen.` : "Deine Einnahmen im Verlauf."}</h2>
            <Zeitstrahl tage={tage} phasen={phasen && phasen.some((p) => p) ? phasen : null} spuren={spuren} gewaehlt={wahl} onWahl={(d) => setWahl(d === wahl ? null : d)} beschreibung={`Zeitstrahl der Einnahmen: ${spuren.map((s) => s.label).join(", ")}`} />
            <p className="zs-tag" aria-live="polite">{wahl ? tagText(wahl) : ""}</p>
          </section>
        </>
      )}
    </>
  );
}
