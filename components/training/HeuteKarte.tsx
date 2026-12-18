"use client";

// Training › Übersicht: die Karte „Heute“ (Konzept im Projektordner trainingsseite-neu/).
// Geplant: Name, Uhrzeit, Dauer, Muskeln und Knöpfe Starten · Verschieben · ⋯. Erledigt: Haken und Garmin-Werte.
// Nichts geplant: Einplanen und Eintragen. Mehrere Einheiten je Tag sind möglich.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import MiniKoerper from "@/components/training/MiniKoerper";
import PlanBlatt from "@/components/tag/PlanBlatt";
import SportIcon from "@/components/ui/SportIcon";
import Icon from "@/components/ui/Icon";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { activityLabel, durationText, loadActivityOverrides, withOverrides, type Activity } from "@/lib/garmin";
import type { Illness, Injury } from "@/lib/health";
import { announceNewData, useRefresh } from "@/lib/refresh";
import { healthEffect, loadSettings, sportOf, SPORTS, type Session } from "@/lib/training";
import { erholungsHinweis, planBelastung, type PlanItem } from "@/lib/erholungPlan";
import { stufe } from "@/lib/muskeln";
import { fokusLaeuft } from "@/components/training/FokusEinheit";

type Vorlage = { id: string; name: string; items: PlanItem[] };

export default function HeuteKarte({ onEintragen }: { onEintragen: () => void }) {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [acts, setActs] = useState<Activity[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [vorlagen, setVorlagen] = useState<Record<string, Vorlage>>({});
  const [illness, setIllness] = useState<Illness | null>(null);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [erholt, setErholt] = useState<string | null>(null);
  const [plan, setPlan] = useState<{ session: Session | null } | null>(null);
  const [mehr, setMehr] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const day = isoDay();
    const [p, a, il, inj, so, set] = await Promise.all([
      sb.from("planned_sessions").select("*").eq("day", day).order("time", { nullsFirst: false }),
      sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, distance_m, avg_hr, max_hr, training_load, sport_override, sport_label").gte("start_local", day).lte("start_local", day + "T23:59:59"),
      sb.from("illnesses").select("*").is("ended_on", null).limit(1),
      sb.from("injuries").select("*").is("ended_on", null),
      loadActivityOverrides(sb, day),
      loadSettings(sb),
    ]);
    const ss = (p.data ?? []) as Session[];
    const verkn = ((set.planVorlagen ?? {}) as Record<string, string>) ?? {};
    setSessions(ss);
    setActs(withOverrides((a.data ?? []) as Activity[], so));
    setIllness(((il.data ?? []) as Illness[])[0] ?? null);
    setInjuries((inj.data ?? []) as Injury[]);
    setLinks(verkn);
    const ids = [...new Set(ss.map((s) => verkn[s.id]).filter(Boolean))];
    if (ids.length) {
      const { data } = await sb.from("workout_templates").select("id, name, items").in("id", ids);
      setVorlagen(Object.fromEntries(((data ?? []) as Vorlage[]).map((v) => [v.id, { ...v, items: Array.isArray(v.items) ? v.items : [] }])));
    }
    setErholt(await erholungsHinweis(sb, day));
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useRefresh(load);

  const sb = supabase();
  if (!sb || sessions === null) return null;

  const run = async (q: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: e } = await q;
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    setMehr(null);
    announceNewData();
    load();
  };

  // Jede Garmin-Aktivität erfüllt höchstens eine geplante Einheit derselben Sportart
  const frei = [...acts];
  const garminFuer = new Map<string, Activity>();
  for (const s of sessions) {
    if (s.status !== "geplant") continue;
    const i = frei.findIndex((a) => sportOf(a) === s.sport);
    if (i >= 0) garminFuer.set(s.id, frei.splice(i, 1)[0]);
  }
  const erledigt = (s: Session) => s.status === "erledigt" || garminFuer.has(s.id);
  const offen = sessions.filter((s) => s.status === "geplant" && !erledigt(s));
  const fertig = sessions.filter((s) => s.status !== "ausgelassen" && erledigt(s));
  const ausgelassen = sessions.filter((s) => s.status === "ausgelassen");
  const ohnePlan = frei; // Garmin-Einheiten ohne geplante Einheit

  const startHref = (s: Session) => {
    if (s.sport === "kettlebell") return links[s.id] ? `/training/kraft?vorlage=${links[s.id]}` : "/training/kraft";
    if (s.sport === "klettern" || s.sport === "ausdauer") return `/training/fokus?sport=${s.sport}&plan=${s.id}` + (s.sport_label ? `&label=${encodeURIComponent(s.sport_label)}` : "");
    return null;
  };
  const laeuft = fokusLaeuft();

  return (
    <section className="card heute-karte" aria-label="Training heute">
      <div className="card-row">
        <span className="eyebrow">Heute</span>
        {!offen.length && !fertig.length && <span className="meta">frei</span>}
      </div>
      {error && <p className="alert alert-inline" role="alert">{error}</p>}

      {laeuft && (
        <Link href={`/training/fokus?sport=${laeuft.sport}`} className="btn btn-dark">Läuft: {laeuft.label || SPORTS[laeuft.sport].label} · Weiter</Link>
      )}

      {offen.map((s) => {
        const v = links[s.id] ? vorlagen[links[s.id]] : undefined;
        const stufen = v ? Object.fromEntries(Object.entries(planBelastung(v.items)).map(([k, n]) => [k, stufe(n)])) : {};
        const eff = healthEffect(s.sport, s.day, illness, injuries);
        const href = startHref(s);
        const hinweis = eff?.text ?? (s.sport === "kettlebell" ? erholt : null);
        return (
          <div key={s.id} className="heute-einheit">
            <div className="heute-kopf">
              {Object.keys(stufen).length > 0 ? <MiniKoerper stufen={stufen} /> : <span className="today-act-icon is-training heute-icon" aria-hidden="true"><SportIcon sport={s.sport} size={26} /></span>}
              <div className="heute-text">
                <b className="heute-name">{s.note?.startsWith("Plan:") ? s.sport_label || SPORTS[s.sport].label : s.note || s.sport_label || SPORTS[s.sport].label}</b>
                <span className="meta">{[s.time, s.duration_min ? s.duration_min + " min" : null, v ? `${v.items.filter((x) => x.kind !== "karate").length} Übungen` : null].filter(Boolean).join(" · ") || SPORTS[s.sport].label}</span>
              </div>
            </div>
            {hinweis && <p className={"meta" + (eff ? " meta-warn" : "")}>{hinweis}</p>}
            <div className="heute-knoepfe">
              {href ? (
                <Link href={href} className="btn btn-dark">Starten</Link>
              ) : (
                <button type="button" className="btn btn-dark" onClick={() => run(sb.from("planned_sessions").update({ status: "erledigt" }).eq("id", s.id))}>Erledigt</button>
              )}
              <button type="button" className="btn btn-quiet" onClick={() => setPlan({ session: s })}>Verschieben</button>
              <button type="button" className="btn btn-quiet heute-mehr" aria-label="Mehr" aria-expanded={mehr === s.id} onClick={() => setMehr(mehr === s.id ? null : s.id)}>⋯</button>
            </div>
            {mehr === s.id && (
              <div className="footer-links left">
                {href && <button type="button" className="btn btn-link" onClick={() => run(sb.from("planned_sessions").update({ status: "erledigt" }).eq("id", s.id))}>Erledigt</button>}
                <button type="button" className="btn btn-link" onClick={() => run(sb.from("planned_sessions").update({ status: "ausgelassen" }).eq("id", s.id))}>Auslassen</button>
                <button type="button" className="btn btn-link" onClick={() => run(sb.from("planned_sessions").delete().eq("id", s.id))}>Löschen</button>
              </div>
            )}
          </div>
        );
      })}

      {[...fertig.map((s) => ({ key: s.id, text: (s.sport_label || SPORTS[s.sport].label) + (garminFuer.get(s.id) ? " · " + durationText(garminFuer.get(s.id)!.duration_s) + " · Garmin" : s.duration_min ? " · " + s.duration_min + " min" : ""), href: garminFuer.get(s.id) ? `/training/einheit/${garminFuer.get(s.id)!.activity_id}` : null })), ...ohnePlan.map((a) => ({ key: String(a.activity_id), text: activityLabel(a) + " · " + durationText(a.duration_s) + " · Garmin", href: `/training/einheit/${a.activity_id}` }))].map((z) => {
        const inhalt = (
          <>
            <span className="fold-ok" aria-hidden="true"><Icon name="haken" size={14} /></span>
            <span className="row-label">{z.text}</span>
            {z.href && <span className="row-chev" aria-hidden="true"><Icon name="weiter" size={18} /></span>}
          </>
        );
        return z.href ? <Link key={z.key} href={z.href} className="card-row list-line unit-link">{inhalt}</Link> : <div key={z.key} className="card-row list-line">{inhalt}</div>;
      })}

      {ausgelassen.map((s) => (
        <div key={s.id} className="card-row list-line">
          <span className="meta">{s.sport_label || SPORTS[s.sport].label} · ausgelassen</span>
          <button type="button" className="btn btn-link" onClick={() => run(sb.from("planned_sessions").update({ status: "geplant" }).eq("id", s.id))}>Zurücksetzen</button>
        </div>
      ))}

      {!offen.length && (
        <div className="heute-knoepfe">
          <button type="button" className="btn btn-dark" onClick={() => setPlan({ session: null })}>Einplanen</button>
          <button type="button" className="btn btn-quiet" onClick={onEintragen}>Eintragen</button>
        </div>
      )}
      {offen.length > 0 && (
        <button type="button" className="btn btn-link" onClick={() => setPlan({ session: null })}>Noch etwas einplanen</button>
      )}
      <PlanBlatt open={!!plan} day={isoDay()} session={plan?.session ?? null} onClose={() => setPlan(null)} onSaved={() => { announceNewData(); load(); }} />
    </section>
  );
}
