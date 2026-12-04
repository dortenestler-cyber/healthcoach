"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { COACH_LIMITS, setCoachPrefs, useCoachPrefs } from "@/lib/prefs";
import { startOfToday } from "@/lib/dates";
import { ladeModus, MODI, speichereModus, type VorschlagModus } from "@/lib/planVorschlag";
import ChipWahl from "@/components/ui/ChipWahl";
import PageHead from "@/components/PageHead";
import { Group, Row, Toggle } from "@/components/SettingsView";

// Coach: Schalter, nur bei „an“ die Einstellungen dazu
export default function CoachSettings() {
  const prefs = useCoachPrefs();
  const [today, setToday] = useState<number | null>(null);
  const [month, setMonth] = useState<{ cost: number; answers: number } | null>(null);
  const [costNote, setCostNote] = useState("");
  const [modus, setModus] = useState<VorschlagModus>("warn");

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    ladeModus(sb).then(setModus).catch(() => {});
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    sb.from("coach_messages")
      .select("id", { count: "exact", head: true })
      .eq("role", "user")
      .gte("created_at", startOfToday().toISOString())
      .then(({ count }) => setToday(count ?? 0));
    sb.from("coach_messages")
      .select("cost_usd")
      .eq("role", "assistant")
      .gte("created_at", monthStart.toISOString())
      .then(({ data, error }) => {
        if (error) {
          setCostNote("Kosten werden erst nach der Datenbank-Ergänzung „coach_kosten“ erfasst.");
          return;
        }
        const rows = (data ?? []) as { cost_usd: number | null }[];
        setMonth({ cost: rows.reduce((s, r) => s + Number(r.cost_usd ?? 0), 0), answers: rows.length });
        if (rows.some((r) => r.cost_usd === null)) setCostNote("Ältere Antworten ohne Kostenangabe zählen nicht mit.");
      });
  }, []);

  const usd = (v: number) => v.toLocaleString("de-DE", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <>
      <Link href="/einstellungen" className="back-link">‹ Einstellungen</Link>
      <PageHead title="Coach" gear={false} />
      <Group title="Coach">
        <Toggle label="Coach" note={prefs.on ? undefined : "Aus: keine Fragen, keine Kosten."} on={prefs.on} onChange={() => setCoachPrefs({ on: !prefs.on })} />
      </Group>
      {prefs.on && (
        <>
          <Group title={`Fragen pro Tag · heute ${today === null ? "…" : today} von ${prefs.dailyLimit}`}>
            <div className="settings-row">
              <ChipWahl label="Fragen pro Tag" optionen={COACH_LIMITS.map((n) => ({ key: String(n), label: String(n) }))} gewaehlt={[String(prefs.dailyLimit)]} onChange={(g) => g[0] && setCoachPrefs({ dailyLimit: Number(g[0]) })} />
            </div>
          </Group>
          <Group title="Vorschläge zum Trainingsplan">
            <div className="settings-row">
              <ChipWahl label="Vorschläge zum Trainingsplan" optionen={MODI} gewaehlt={[modus]} onChange={(g) => { const m = g[0] as VorschlagModus | undefined; const sb = supabase(); if (m && sb) { setModus(m); void speichereModus(sb, m); } }} />
            </div>
          </Group>
          <Group title="Kosten">
            <Row
              label="Kosten diesen Monat"
              note={costNote || (month ? `${month.answers} ${month.answers === 1 ? "Antwort" : "Antworten"}, Preise laut Anthropic` : undefined)}
              value={month ? usd(month.cost) : "…"}
            />
          </Group>
        </>
      )}
    </>
  );
}
