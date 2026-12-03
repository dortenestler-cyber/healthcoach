"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import PageHead from "@/components/PageHead";
import { Group, Row } from "@/components/SettingsView";
import Icon from "@/components/ui/Icon";
import MedSheet from "@/components/medikamente/MedSheet";
import PauseSheet from "@/components/medikamente/PauseSheet";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { isPaused, MED_PRESETS, WEEKDAYS, type Medication } from "@/lib/health";

// Medikamente und Supplements verwalten: Liste, hinzufügen, ändern, pausieren, löschen.
// Pausieren erhält alle Einnahmen. Löschen gibt es nur bei pausierten Mitteln und nimmt die Einnahmen dazu mit.
const dayText = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });

function scheduleText(m: Medication): string {
  const parts: string[] = [];
  if (m.regular) {
    parts.push(m.times.length ? m.times.join(" · ") : "regelmäßig");
    parts.push(m.weekdays?.length && m.weekdays.length < 7 ? m.weekdays.map((d) => WEEKDAYS[d - 1]).join(", ") : "täglich");
  }
  if (m.as_needed) parts.push("bei Bedarf");
  if (m.amount) parts.push(m.amount);
  return parts.join(" · ");
}

export default function MedsView() {
  const [meds, setMeds] = useState<Medication[] | null>(null);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<{ med: Medication | null } | null>(null);
  const [pause, setPause] = useState<Medication | null>(null);
  const today = isoDay();

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data, error: e } = await sb.from("medications").select("*").order("created_at");
    if (e) return setError("Medikamente konnten nicht geladen werden: " + e.message);
    setMeds((data ?? []) as Medication[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: e } = await p;
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    load();
  };

  const sb = supabase();
  if (!sb) return null;
  const list = meds ?? [];
  const running = list.filter((m) => !isPaused(m, today));
  const paused = list.filter((m) => isPaused(m, today));
  const line = (m: Medication) => <Row key={m.id} label={m.name} note={scheduleText(m)} onClick={() => setSheet({ med: m })} />;

  return (
    <>
      <Link href="/einstellungen" className="back-link"><Icon name="zurueck" size={16} /> Einstellungen</Link>
      <PageHead title="Medikamente & Supplements" gear={false} />
      {error && <p className="alert" role="alert">{error}</p>}

      {meds !== null && list.length === 0 && (
        <section className="card">
          <h2>Deine Mittel anlegen</h2>
          <p>Soll ich Bufori (morgens und abends, dazu bei Bedarf) sowie Omega-3, Magnesium und Vitamin D (täglich 08:00) anlegen? Uhrzeiten und Mengen kannst du danach anpassen.</p>
          <button type="button" className="btn btn-dark" onClick={() => run(sb.from("medications").insert(MED_PRESETS))}>Ja, anlegen</button>
        </section>
      )}

      {(["medikament", "supplement"] as const).map((k) => {
        const items = running.filter((m) => m.kind === k);
        return items.length > 0 && <Group key={k} title={k === "medikament" ? "Medikamente" : "Supplements"}>{items.map(line)}</Group>;
      })}

      {paused.length > 0 && (
        <Group title="Pausiert">
          {paused.map((m) => (
            <Row key={m.id} label={m.name} value={m.active && m.paused_until ? "bis " + dayText(m.paused_until) : "Pausiert"} note={scheduleText(m)} onClick={() => setSheet({ med: m })} />
          ))}
        </Group>
      )}

      <button type="button" className="btn btn-primary" onClick={() => setSheet({ med: null })}>+ Hinzufügen</button>

      {sheet && (
        <MedSheet
          key={sheet.med?.id ?? "neu"}
          med={sheet.med}
          onClose={() => setSheet(null)}
          onSave={(m) => {
            const med = sheet.med;
            setSheet(null);
            run(med ? sb.from("medications").update(m).eq("id", med.id) : sb.from("medications").insert(m));
          }}
          extra={
            sheet.med && (
              <div className="footer-links left">
                {isPaused(sheet.med, today) ? (
                  <button type="button" className="btn btn-link" onClick={() => { const id = sheet.med!.id; setSheet(null); run(sb.from("medications").update({ active: true, paused_until: null }).eq("id", id)); }}>
                    Wieder aufnehmen
                  </button>
                ) : (
                  <button type="button" className="btn btn-link" onClick={() => { setPause(sheet.med); setSheet(null); }}>
                    Pausieren
                  </button>
                )}
              </div>
            )
          }
          onDelete={
            sheet.med && isPaused(sheet.med, today)
              ? () => {
                  const id = sheet.med!.id;
                  setSheet(null);
                  run(sb.from("medications").delete().eq("id", id));
                }
              : undefined
          }
        />
      )}
      {pause && (
        <PauseSheet
          name={pause.name}
          onClose={() => setPause(null)}
          onSave={(until) => {
            const id = pause.id;
            setPause(null);
            run(sb.from("medications").update(until ? { active: true, paused_until: until } : { active: false, paused_until: null }).eq("id", id));
          }}
        />
      )}
    </>
  );
}
