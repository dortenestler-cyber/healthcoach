"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import PageHead from "@/components/PageHead";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import LiveEinheit from "@/components/training/kraft/LiveEinheit";
import Nachbearbeiten from "@/components/training/kraft/Nachbearbeiten";
import Anordnen from "@/components/training/kraft/Anordnen";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay, longDate, shiftDay } from "@/lib/dates";
import { useRefresh } from "@/lib/refresh";
import { abgleich, garminKandidaten, gruppeBereinigen, volumen, type GarminAct, type Workout, type WSet } from "@/lib/kraft";
import { durationText } from "@/lib/garmin";

const AKTIV = "kraft-aktiv";
const lsGet = () => { try { return localStorage.getItem(AKTIV); } catch { return null; } };
const lsSet = (v: string | null) => { try { v ? localStorage.setItem(AKTIV, v) : localStorage.removeItem(AKTIV); } catch { /* ok */ } };

// Garmin-Aktivitäten der Tage um ein Log laden und verknüpfen. Eine Einheit im Verlauf, nichts wird doppelt gezählt.
export async function garminAbgleichen(w: Workout): Promise<"auto" | "vorschlag" | "keine"> {
  const sb = supabase();
  if (!sb) return "keine";
  const von = shiftDay(w.day, -1);
  const bis = shiftDay(w.day, 1);
  const [a, v] = await Promise.all([
    sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, avg_hr, max_hr, sport_override").gte("start_local", von).lte("start_local", bis + "T23:59:59"),
    sb.from("workouts").select("id, garmin_activity_id").not("garmin_activity_id", "is", null),
  ]);
  if (a.error) return "keine";
  const vergeben = new Map(((v.data ?? []) as { id: string; garmin_activity_id: number }[]).map((r) => [r.garmin_activity_id, r.id]));
  const treffer = abgleich(garminKandidaten(w, ((a.data ?? []) as GarminAct[]), vergeben));
  if (!treffer) return "keine";
  await sb.from("workouts").update({ garmin_activity_id: treffer.activity_id, link_state: treffer.state }).eq("id", w.id);
  return treffer.state;
}

export default function KraftView() {
  const sb = supabase();
  const [aktiv, setAktiv] = useState<Workout | null>(null);
  const [liste, setListe] = useState<Workout[]>([]);
  const [saetze, setSaetze] = useState<WSet[]>([]);
  const [acts, setActs] = useState<Map<number, GarminAct>>(new Map());
  const [fehler, setFehler] = useState("");
  const [bereit, setBereit] = useState(false);
  const [nach, setNach] = useState<Workout | null>(null);
  const [blatt, setBlatt] = useState<Workout | null>(null);
  const [auswahl, setAuswahl] = useState<GarminAct[]>([]);
  const [vorlagen, setVorlagen] = useState<{ id: string; name: string }[]>([]);
  type VItem = { exercise: string; group?: number | null; [k: string]: unknown };
  const [bearb, setBearb] = useState<{ id: string; name: string; items: VItem[] } | null>(null);

  const laden = useCallback(async () => {
    if (!sb) return;
    const { data, error } = await sb.from("workouts").select("*").order("started_at", { ascending: false }).limit(30);
    if (error) {
      setFehler(error.message.includes("workouts") ? "Die Tabellen für das Krafttraining fehlen noch (Migration 20261208090000)." : error.message);
      setBereit(true);
      return;
    }
    const alle = (data ?? []) as Workout[];
    const offen = alle.find((w) => !w.ended_at);
    const gemerkt = lsGet();
    setAktiv(offen && (!gemerkt || gemerkt === offen.id) ? offen : offen ?? null);
    // Später synchronisierte Garmin-Aktivität: Logs ohne Treffer der letzten 3 Tage erneut prüfen
    const ohne = alle.filter((w) => w.ended_at && w.link_state === "keine" && w.day >= isoDay(daysAgo(3)));
    let geaendert = false;
    for (const w of ohne) if ((await garminAbgleichen(w)) !== "keine") geaendert = true;
    const fertig = geaendert ? (((await sb.from("workouts").select("*").order("started_at", { ascending: false }).limit(30)).data ?? []) as Workout[]) : alle;
    setListe(fertig.filter((w) => w.ended_at));
    const ids = fertig.filter((w) => w.ended_at).map((w) => w.id);
    if (ids.length) {
      const { data: s } = await sb.from("workout_sets").select("*").in("workout_id", ids).not("done_at", "is", null);
      setSaetze((s ?? []) as WSet[]);
    }
    const gids = fertig.map((w) => w.garmin_activity_id).filter((x): x is number => x !== null);
    if (gids.length) {
      const { data: g } = await sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, avg_hr, max_hr").in("activity_id", gids);
      setActs(new Map(((g ?? []) as GarminAct[]).map((a) => [a.activity_id, a])));
    }
    const { data: vl } = await sb.from("workout_templates").select("id, name").order("created_at", { ascending: false }).limit(12);
    setVorlagen((vl ?? []) as { id: string; name: string }[]);
    setBereit(true);
  }, [sb]);

  useRefresh(laden);
  useEffect(() => { laden(); }, [laden]);

  const starten = async (vorlage?: { id: string; name: string }) => {
    if (!sb) return;
    const { data, error } = await sb.from("workouts").insert({ day: isoDay(), started_at: new Date().toISOString(), name: vorlage?.name ?? "Krafttraining", template_id: vorlage?.id ?? null }).select("*").single();
    if (error || !data) return setFehler("Einheit konnte nicht gestartet werden: " + (error?.message ?? ""));
    lsSet((data as Workout).id);
    setAktiv(data as Workout);
  };

  // Aus dem Wochenplan: ?vorlage=<id> startet die Einheit mit dieser Vorlage (einmal, dann Adresse bereinigen)
  const autoStart = useRef(false);
  useEffect(() => {
    if (!bereit || aktiv || autoStart.current) return;
    const id = new URLSearchParams(window.location.search).get("vorlage");
    if (!id) return;
    autoStart.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    (async () => {
      const { data } = await sb!.from("workout_templates").select("id, name").eq("id", id).maybeSingle();
      if (data) await starten(data as { id: string; name: string });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bereit, aktiv]);

  const vorlageOeffnen = async (v: { id: string; name: string }) => {
    const { data } = await sb!.from("workout_templates").select("items").eq("id", v.id).maybeSingle();
    setBearb({ ...v, items: ((data as { items?: VItem[] } | null)?.items ?? []) });
  };
  const vorlageSpeichern = async (items: VItem[]) => {
    if (!bearb) return;
    setBearb({ ...bearb, items });
    const { error } = await sb!.from("workout_templates").update({ items }).eq("id", bearb.id);
    if (error) setFehler("Vorlage konnte nicht gespeichert werden: " + error.message);
  };

  const ende = async (abgebrochen?: boolean) => {
    const w = aktiv;
    lsSet(null);
    setAktiv(null);
    if (w && !abgebrochen) {
      const { data } = await sb!.from("workouts").select("*").eq("id", w.id).single();
      if (data) await garminAbgleichen(data as Workout);
    }
    laden();
  };

  const trennen = async (w: Workout) => {
    await sb!.from("workouts").update({ garmin_activity_id: null, link_state: "getrennt" }).eq("id", w.id);
    setBlatt(null);
    laden();
  };
  const bestaetigen = async (w: Workout) => {
    await sb!.from("workouts").update({ link_state: "manuell" }).eq("id", w.id);
    setBlatt(null);
    laden();
  };
  const oeffneBlatt = async (w: Workout) => {
    setBlatt(w);
    const { data } = await sb!.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, avg_hr, max_hr").gte("start_local", w.day).lte("start_local", w.day + "T23:59:59").order("start_local");
    setAuswahl((data ?? []) as GarminAct[]);
  };
  const verbinden = async (w: Workout, a: GarminAct) => {
    // Aktivität gehört höchstens zu einem Log
    await sb!.from("workouts").update({ garmin_activity_id: null, link_state: "getrennt" }).eq("garmin_activity_id", a.activity_id).neq("id", w.id);
    await sb!.from("workouts").update({ garmin_activity_id: a.activity_id, link_state: "manuell" }).eq("id", w.id);
    setBlatt(null);
    laden();
  };

  if (!sb) return null;

  return (
    <>
      <Link href="/training/kettlebell" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Kettlebell</Link>
      <PageHead title="Krafttraining" tone="training" kalender="training" />
      {fehler && <p className="alert">{fehler}</p>}

      {aktiv ? (
        <LiveEinheit workout={aktiv} onEnde={ende} />
      ) : (
        bereit && !fehler && (
          <>
            <button type="button" className="btn btn-dark" onClick={() => starten()}>Einheit starten</button>
            {vorlagen.length > 0 && (
              <section className="card">
                <h2>Aus Vorlage</h2>
                <div className="chips">
                  {vorlagen.map((v) => (
                    <span key={v.id} className="kraft-vorlage">
                      <button type="button" className="pill" onClick={() => starten(v)}>{v.name}</button>
                      <button type="button" className="btn btn-link" onClick={() => vorlageOeffnen(v)} aria-label={`${v.name} anordnen`}>Anordnen</button>
                    </span>
                  ))}
                </div>
              </section>
            )}
            <Link href="/training/baukasten" className="card card-link-row" aria-label="Plan bauen">
              <b>Plan bauen</b>
              <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
            </Link>
            <Link href="/training/uebungen" className="card card-link-row" aria-label="Übungsbibliothek öffnen">
              <b>Übungen</b>
              <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
            </Link>
            <Link href="/training/kraft/import" className="card card-link-row" aria-label="Plan aus Screenshots übernehmen">
              <b>Plan aus Screenshots übernehmen</b>
              <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
            </Link>
            {liste.length === 0 && (
              <section className="card">
                <h2>Noch keine Einheit</h2>
              </section>
            )}
            {liste.map((w) => {
              const s = saetze.filter((x) => x.workout_id === w.id);
              const g = w.garmin_activity_id ? acts.get(w.garmin_activity_id) : undefined;
              const namen = Array.from(new Set(s.map((x) => x.exercise)));
              return (
                <section key={w.id} className="card">
                  <div className="card-row">
                    <h2>{longDate(new Date(w.started_at))}</h2>
                    {w.effort && <span className="meta">Anstrengung {w.effort}</span>}
                  </div>
                  <div className="kraft-zahlen">
                    <div><span className="eyebrow">Dauer</span><strong className="value-big">{g?.duration_s ? durationText(g.duration_s) : w.ended_at ? Math.round((new Date(w.ended_at).getTime() - new Date(w.started_at).getTime()) / 60000) + " min" : "–"}</strong></div>
                    <div><span className="eyebrow">{g?.avg_hr ? "Ø Puls" : "Volumen"}</span><strong className="value-big">{g?.avg_hr ?? Math.round(volumen(s)).toLocaleString("de-DE") + " kg"}</strong></div>
                  </div>
                  <p className="meta">{namen.join(" · ")} · {s.length} Sätze · {Math.round(volumen(s)).toLocaleString("de-DE")} kg Volumen</p>
                  <div className="card-row">
                    {g ? (
                      <span className="chip chip-ok">{w.link_state === "vorschlag" ? "Garmin vorgeschlagen" : "mit Garmin verbunden"}</span>
                    ) : (
                      <span className="chip chip-warn">{w.link_state === "getrennt" ? "ohne Garmin" : "Puls folgt, wenn Garmin synchronisiert hat"}</span>
                    )}
                    <span>
                      <button type="button" className="btn btn-link" onClick={() => setNach(w)}>Bearbeiten</button>
                      <button type="button" className="btn btn-link" onClick={() => oeffneBlatt(w)}>Garmin</button>
                    </span>
                  </div>
                </section>
              );
            })}
          </>
        )
      )}

      {bearb && (
        <Anordnen
          open
          titel={bearb.name}
          liste={bearb.items.map((it) => ({ ...it, name: it.exercise, gruppe: it.group ?? null }))}
          onChange={(neu) => vorlageSpeichern(gruppeBereinigen(neu).map(({ name: _n, gruppe, ...rest }) => ({ ...rest, group: gruppe })) as VItem[])}
          onClose={() => setBearb(null)}
        />
      )}

      <Nachbearbeiten workout={nach} saetze={saetze} onClose={() => setNach(null)} onGeaendert={laden} />

      <EditSheet title="Garmin-Aktivität" open={!!blatt} onClose={() => setBlatt(null)} instant>
        {blatt && (
          <>
            {blatt.garmin_activity_id && acts.get(blatt.garmin_activity_id) && (
              <div className="stack">
                <span className="row-strong">{acts.get(blatt.garmin_activity_id)?.name ?? "Aktivität"} · {acts.get(blatt.garmin_activity_id)?.start_local?.slice(11, 16)}</span>
                <div className="footer-links left">
                  {blatt.link_state === "vorschlag" && <button type="button" className="btn btn-dark" onClick={() => bestaetigen(blatt)}>Passt</button>}
                  <button type="button" className="btn btn-soft" onClick={() => trennen(blatt)}>Garmin trennen</button>
                </div>
              </div>
            )}
            <span className="eyebrow">Aktivitäten am {longDate(new Date(blatt.day + "T12:00:00"))}</span>
            {auswahl.length === 0 && <p className="meta">Keine Garmin-Aktivität an diesem Tag.</p>}
            {auswahl.map((a) => (
              <button key={a.activity_id} type="button" className="btn btn-quiet" onClick={() => verbinden(blatt, a)}>
                {a.name ?? a.type_key ?? "Aktivität"} · {a.start_local?.slice(11, 16)} · {durationText(a.duration_s)}
              </button>
            ))}
          </>
        )}
      </EditSheet>
    </>
  );
}
