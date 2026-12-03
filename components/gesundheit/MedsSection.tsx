"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import MedsUebersicht from "@/components/gesundheit/MedsUebersicht";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import { interactionNotes, isPaused, MED_NOTES, WEEKDAYS, usualRange, weeklyCounts, weekStart, type Medication } from "@/lib/health";

const WEEKS = 9;

function scheduleText(m: Medication): string {
  const parts: string[] = [];
  if (m.regular && m.times.length) parts.push("Regelmäßig " + m.times.join(" und "));
  else if (m.regular) parts.push("Regelmäßig");
  if (m.regular && m.weekdays?.length && m.weekdays.length < 7) parts.push(m.weekdays.map((d) => WEEKDAYS[d - 1]).join(", "));
  if (m.as_needed) parts.push(m.regular ? "dazu bei Bedarf" : "Bei Bedarf");
  return parts.join(", ");
}

export default function MedsSection() {
  const [meds, setMeds] = useState<Medication[] | null>(null);
  const [hubIntakes, setHubIntakes] = useState<{ at: string }[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [m, i] = await Promise.all([
      sb.from("medications").select("*").order("created_at"),
      sb.from("medication_intakes").select("at").eq("as_needed", true).gte("at", weekStart(daysAgo(7 * (WEEKS - 1))).toISOString()),
    ]);
    if (m.error) {
      setError("Medikamente konnten nicht geladen werden: " + m.error.message);
      return;
    }
    setMeds((m.data ?? []) as Medication[]);
    setHubIntakes((i.data ?? []) as { at: string }[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const today = isoDay();
  const active = (meds ?? []).filter((m) => !isPaused(m, today));
  const hasNeeded = active.some((m) => m.as_needed);
  const counts = weeklyCounts(hubIntakes, WEEKS);
  const range = usualRange(counts.slice(0, -1));
  const current = counts[counts.length - 1];

  return (
    <>
      {error && <p className="alert" role="alert">{error}</p>}

      {meds !== null && meds.length === 0 && (
        <section className="card">
          <h2>Noch keine Mittel</h2>
          <Link href="/einstellungen/medikamente" className="btn btn-dark">In den Einstellungen anlegen</Link>
        </section>
      )}

      {active.length > 0 && <MedsUebersicht meds={active} />}

      {active.length > 0 && <h2 className="gz-titel">Deine Mittel</h2>}
      {active.map((m) => {
        const notes = m.notes_key ? MED_NOTES[m.notes_key] : null;
        const isOpen = open === m.id;
        return (
          <section key={m.id} className="card">
            <button type="button" className="card-toggle" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : m.id)}>
              <span className="stack">
                <span className="row-strong">{m.name}</span>
                <span className="meta">
                  {scheduleText(m)}
                  {m.amount ? " · " + m.amount : ""}
                </span>
              </span>
              <span className={m.kind === "medikament" ? "badge badge-strong" : "badge"}>{m.kind === "medikament" ? "Medikament" : "Supplement"}</span>
            </button>
            {isOpen && (
              <div className="expand">
                {notes ? (
                  <>
                    <span className="eyebrow">Worauf achten</span>
                    <ul className="tips">
                      {notes.tips.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <span className="meta">{notes.source}</span>
                  </>
                ) : (
                  <p>Für dieses Mittel hat die App keine geprüften Hinweise. Lies die Gebrauchsinformation oder frag in der Apotheke.</p>
                )}
                <div className="footer-links left">
                  <Link href="/einstellungen/medikamente" className="btn btn-link">Ändern in den Einstellungen</Link>
                </div>
              </div>
            )}
          </section>
        );
      })}

      {meds !== null && meds.length > 0 && (
        <>
          {interactionNotes(meds).map((n) => (
            <p key={n.text} className={n.warn ? "alert" : "note-ok"}>
              {n.text}
            </p>
          ))}
        </>
      )}

      {hasNeeded && (
        <section className="card">
          <span className="eyebrow">Bedarf pro Woche</span>
          <h2 className="card-title-lg">{current > range.hi ? `Diese Woche ${current} Einnahmen, mehr als üblich (${range.lo}–${range.hi}).` : `Diese Woche ${current} Einnahmen, üblich ${range.lo}–${range.hi}.`}</h2>
          <div className="bars" role="img" aria-label={`Bedarfs-Einnahmen der letzten ${WEEKS} Wochen, diese Woche ${current}`}>
            {counts.map((c, i) => {
              const over = c > range.hi;
              const now = i === counts.length - 1;
              return (
                <div key={i} className="bar-col">
                  <span className="bar-val">{c}</span>
                  <span className="bar" style={{ height: Math.max(3, c * 8) + "px", background: over ? (now ? "var(--warn)" : "var(--warn-mid)") : now ? "var(--text)" : "var(--line-strong)" }} />
                </div>
              );
            })}
          </div>
          {current > range.hi && <p className="alert">Diese Woche brauchst du mehr Bedarfs-Hübe als sonst. Bitte ärztlich abklären. Atemnot trotz Inhalator ist ein Notfall: 112.</p>}
        </section>
      )}


    </>
  );
}

