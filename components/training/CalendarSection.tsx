"use client";

// Training › Kalender: gemeinsamer Monatskalender (Ebenen Training, Zyklus, Symptome) und daneben das Tagesblatt.
// Konzept docs/konzept-buendeln.md, Bausteine 1 (Tagesblatt) und 2 (Kalender mit Ebenen).

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import type { Activity } from "@/lib/garmin";
import { SPOTS, type Injury } from "@/lib/health";
import type { Data } from "@/lib/insights";
import { cycleToday, dayRule, PHASES } from "@/lib/cycle";
import Monatskalender, { type Ebene, type Punkt, type ZeichenEbene } from "@/components/kalender/Monatskalender";
import { personalRange, seriesOf } from "@/lib/baseline";
import Tagesblatt from "@/components/tag/Tagesblatt";
import ZeitraumLeiste from "@/components/kalender/Zeitraum";
import TwoCol from "@/components/ui/TwoCol";
import { sportOf, SPORTS, type Session, type Sport } from "@/lib/training";
import Icon from "@/components/ui/Icon";
import { erholungsHinweis } from "@/lib/erholungPlan";
import { kalenderHinweise, naechstes, periodeSenktErholung, kurzTag } from "@/lib/kalenderHinweise";
import { ladeTermine, type Termin } from "@/lib/kalenderTermine";
import type { Illness } from "@/lib/health";

const monthBounds = (d: Date) => [isoDay(new Date(d.getFullYear(), d.getMonth(), 1)), isoDay(new Date(d.getFullYear(), d.getMonth() + 1, 0))] as const;
const weekBounds = (d: Date) => {
  const mo = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7), 12);
  return [isoDay(mo), isoDay(new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + 6, 12))] as const;
};
const WT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

type Span = { started_on: string; ended_on: string | null };

// ebenen/start/merken: welche Ebenen es gibt, welche zu Beginn an sind, wo die Wahl gemerkt wird.
// tag: zuerst gewählter Tag. kompakt: Tagesblatt ohne Kacheln (zentraler Kalender).
export default function CalendarSection({
  data,
  ebenen = ["training", "zyklus", "symptome"],
  start,
  merken = "training",
  tag,
  kompakt = false,
  woche = false,
  zeitraum = false,
  vorschau = false,
  onChanged,
  onTag,
}: {
  data: Data | null;
  ebenen?: Ebene[];
  start?: Ebene[];
  merken?: string;
  tag?: string;
  kompakt?: boolean;
  woche?: boolean; // Wochenstreifen statt Monat (Training › Übersicht), mit Link zum zentralen Kalender
  vorschau?: boolean; // zentraler Kalender neu: feste Zeichen, Als Nächstes, Hinweise, Termine, Verschieben
  zeitraum?: boolean; // mehrere Tage wählen (zentraler Kalender, Paket 6)
  onChanged?: () => void; // nach Eintragen im Zeitraum: Daten der Seite neu laden
  onTag?: (day: string) => void; // Wochenstreifen: Tipp auf einen Tag öffnet das Tagesblatt außerhalb (kein eigenes Tagesblatt hier)
}) {
  const today = isoDay();
  const [[first, last], setRange] = useState<readonly [string, string]>(() => (woche ? weekBounds(new Date()) : monthBounds(new Date())));
  const [bereich, setBereich] = useState<{ von: string; bis: string } | null>(null);
  const [anker, setAnker] = useState<string | null>(null); // erster Tag des Zeitraums
  const waehle = (day: string) => {
    if (!anker) return setSelected(day);
    setBereich(day < anker ? { von: day, bis: anker } : { von: anker, bis: day });
  };
  const starteZeitraum = (day: string) => {
    setAnker(day);
    setBereich({ von: day, bis: day });
  };
  const [selected, setSelected] = useState(tag && /^\d{4}-\d{2}-\d{2}$/.test(tag) ? tag : today);
  const [spans, setSpans] = useState<{ krank: (Span & { label: string })[]; verletzt: (Span & { spot: string })[] }>({ krank: [], verletzt: [] });
  const mitZeichen = ebenen.some((e) => ["gewohnheiten", "krank", "medikamente", "schlaf"].includes(e));
  const [sessions, setSessions] = useState<Session[]>([]);
  const [acts, setActs] = useState<Activity[]>([]);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [error, setError] = useState("");
  const [termine, setTermine] = useState<Termin[]>([]);
  const [illness, setIllness] = useState<Illness | null>(null);
  const [erholung, setErholung] = useState<Record<string, string>>({});
  const [verschiebe, setVerschiebe] = useState<{ day: string; id: string | null } | null>(null);

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    if (vorschau) {
      const [t, il] = await Promise.all([ladeTermine(sb, first, last), sb.from("illnesses").select("*").is("ended_on", null).limit(1)]);
      setTermine(t);
      setIllness(((il.data ?? [])[0] as Illness | undefined) ?? null);
    }
    const [p, a, inj, ills, injs] = await Promise.all([
      sb.from("planned_sessions").select("*").gte("day", first).lte("day", last).order("day"),
      sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, distance_m, avg_hr, max_hr, training_load, sport_override, sport_label").gte("start_local", first).lte("start_local", last + "T23:59:59"),
      sb.from("injuries").select("*").is("ended_on", null),
      mitZeichen ? sb.from("illnesses").select("label, started_on, ended_on").lte("started_on", last).or(`ended_on.is.null,ended_on.gte.${first}`) : Promise.resolve({ data: [] }),
      mitZeichen ? sb.from("injuries").select("spot, started_on, ended_on").lte("started_on", last).or(`ended_on.is.null,ended_on.gte.${first}`) : Promise.resolve({ data: [] }),
    ]);
    setSpans({ krank: (ills.data ?? []) as (Span & { label: string })[], verletzt: (injs.data ?? []) as (Span & { spot: string })[] });
    if (p.error) setError("Kalender konnte nicht geladen werden: " + p.error.message);
    setSessions((p.data ?? []) as Session[]);
    setActs((a.data ?? []) as Activity[]);
    setInjuries((inj.data ?? []) as Injury[]);
  }, [first, last, mitZeichen, vorschau]);

  useEffect(() => {
    load();
  }, [load]);

  // Erholung der Muskeln gegen Krafteinheiten in den nächsten drei Tagen (Logik aus Plan bauen)
  useEffect(() => {
    const sb = supabase();
    if (!vorschau || !sb) return;
    let aktiv = true;
    const tage = [...new Set(sessions.filter((x) => x.status === "geplant" && x.sport === "kettlebell" && x.day >= today && x.day <= isoDay(new Date(Date.now() + 3 * 864e5))).map((x) => x.day))];
    Promise.all(tage.map(async (d) => [d, await erholungsHinweis(sb, d)] as const)).then((r) => {
      if (aktiv) setErholung(Object.fromEntries(r.filter((x): x is readonly [string, string] => !!x[1])));
    });
    return () => {
      aktiv = false;
    };
  }, [sessions, vorschau, today]);

  if (!supabase()) return null;

  const actsOn = (day: string) => acts.filter((a) => (a.start_local ?? "").slice(0, 10) === day);
  const sessOn = (day: string) => sessions.filter((s) => s.day === day);

  // Training je Tag: geplant hohl, erledigt (selbst oder Garmin) voll, Garmin-Einheiten ohne Plan voll
  const punkte = (day: string): Punkt[] => {
    const out: Punkt[] = [];
    const a = actsOn(day);
    for (const s of sessOn(day)) {
      if (s.status === "ausgelassen") continue;
      out.push({ key: s.id, sport: s.sport, filled: s.status === "erledigt" || a.some((x) => sportOf(x) === s.sport) });
    }
    for (const x of a) {
      const sp = sportOf(x);
      if (!sessOn(day).some((s) => s.sport === sp)) out.push({ key: String(x.activity_id), sport: sp, filled: true });
    }
    return out;
  };

  // Zeichen der weiteren Ebenen (zentraler Kalender)
  const covers = (x: Span, day: string) => x.started_on <= day && (x.ended_on === null || x.ended_on >= day);
  const diaryBy = new Map((data?.diary ?? []).map((d) => [d.day, d]));
  const hubDays = new Set((data?.hubs ?? []).map((h) => h.day));
  const schlaf = data ? seriesOf("schlaf", data.daily) : [];
  const schlafBy = new Map(schlaf.map((pt) => [pt.day, pt.value]));
  const zeichen: Partial<Record<ZeichenEbene, (day: string) => string | null>> = {
    gewohnheiten: (day) => {
      const n = diaryBy.get(day)?.influences?.length ?? 0;
      return n ? `${n} ${n === 1 ? "Gewohnheit" : "Gewohnheiten"}` : null;
    },
    krank: (day) => {
      if (day > today) return null;
      const k = spans.krank.find((x) => covers(x, day));
      const v = spans.verletzt.find((x) => covers(x, day));
      return [k && k.label, v && `${SPOTS[v.spot]?.label ?? "verletzt"} verletzt`].filter(Boolean).join(", ") || null;
    },
    medikamente: (day) => (hubDays.has(day) ? "Bedarfs-Medikament genommen" : null),
    schlaf: (day) => {
      const v = schlafBy.get(day);
      if (v == null || day > today) return null;
      const r = personalRange(schlaf, day);
      return r && v < r.lo ? "Schlaf unter deinem Bereich" : null;
    },
  };

  // Vorausschau: Hinweise zur Planung, Als Nächstes, Zeichen im Raster
  const hinweise = vorschau && data
    ? kalenderHinweise({
        today,
        sessions,
        diary: data.diary,
        illness,
        injuries,
        erholung,
        periodeEigen: periodeSenktErholung(data.diary, data.daily.map((d) => ({ day: d.day, value: d.hrv_last_night })), today),
      })
    : [];
  const naechste = vorschau && data ? naechstes({ today, sessions, diary: data.diary, hinweise, termine }) : [];
  const geplantAm = (day: string) => sessions.filter((x) => x.status === "geplant" && x.day === day);
  const verschiebeNach = async (ziel: string) => {
    const sb = supabase();
    if (!sb || !verschiebe?.id) return;
    const { error: e } = await sb.from("planned_sessions").update({ day: ziel, source: "eigen" }).eq("id", verschiebe.id);
    if (e) return setError("Das hat nicht geklappt: " + e.message);
    setError("");
    setVerschiebe(null);
    setSelected(ziel);
    load();
    onChanged?.();
  };

  // Vorschlag im Tagesblatt: heute mit voller Regelreihenfolge, sonst nur der Phasenvorschlag
  const rehaSports = [...new Set(injuries.flatMap((i) => SPOTS[i.spot]?.sports ?? []))].map((s) => SPORTS[s as Sport]?.label ?? s);
  const selCycle = data ? cycleToday(selected, data.diary) : null;
  const rule = data && selected === today ? dayRule(today, data, rehaSports) : null;
  const dayBlock = (() => {
    if (!data || !selCycle) return null;
    const p = selCycle.phase ? PHASES[selCycle.phase] : null;
    if (rule && rule.level !== "phase") return { title: rule.title, text: rule.text, rpe: null as string | null, tone: rule.level === "reha" ? "suggest-training" : "suggest-warn" };
    if (!p) return { title: "Phase noch unbekannt", text: "Trag deine Periode im Tagebuch ein, dann kann die App die Phase schätzen.", rpe: null, tone: "" };
    return { title: selected < today ? "Vorschlag für diese Phase" : "Vorschlag", text: `${p.suggestion}. ${p.hint}`, rpe: p.rpe, tone: "suggest-cycle" };
  })();

  return (
    <>
      {error && <p className="alert" role="alert">{error}</p>}

      {/* Am Computer Kalender und Tagesblatt nebeneinander (TwoCol), auf dem iPhone untereinander */}
      {woche && onTag ? (
        <WochenStreifen
          first={first}
          today={today}
          selected=""
          punkte={punkte}
          onPick={onTag}
          onShift={(n) => {
            const mo = new Date(first + "T12:00:00");
            mo.setDate(mo.getDate() + 7 * n);
            setRange(weekBounds(mo));
          }}
        />
      ) : (
      <TwoCol
        left={
          woche ? (
            <WochenStreifen
              first={first}
              today={today}
              selected={selected}
              punkte={punkte}
              onPick={setSelected}
              onShift={(n) => {
                const mo = new Date(first + "T12:00:00");
                mo.setDate(mo.getDate() + 7 * n);
                setRange(weekBounds(mo));
              }}
            />
          ) : (
          <Monatskalender
            today={today}
            diary={data?.diary ?? []}
            ebenen={ebenen}
            start={start}
            merken={merken}
            punkte={punkte}
            zeichen={mitZeichen ? zeichen : undefined}
            selected={bereich ? null : selected}
            onPick={verschiebe?.id ? verschiebeNach : zeitraum ? waehle : setSelected}
            bereich={bereich}
            fest={vorschau}
            hinweisTage={vorschau ? new Set(hinweise.map((h) => h.day)) : undefined}
            terminTage={vorschau ? new Set(termine.map((t) => t.day)) : undefined}
            onLangDruck={
              vorschau
                ? (day) => {
                    const g = geplantAm(day);
                    if (g.length) setVerschiebe({ day, id: g.length === 1 ? g[0].id : null });
                    else if (zeitraum) starteZeitraum(day);
                  }
                : zeitraum
                  ? starteZeitraum
                  : undefined
            }
            onMonth={(f, l) => setRange([f, l])}
            maxForward={12}
            footer={
              vorschau && naechste.length ? (
                <div className="kal-next">
                  <span className="eyebrow">Als Nächstes</span>
                  {naechste.map((n) => (
                    <button key={n.key} type="button" className="kal-next-row btn-row" onClick={() => setSelected(n.day)}>
                      <span className={`kal-next-ic ${n.art}`} aria-hidden="true">{n.art === "zyklus" ? "●" : n.art === "training" ? "T" : n.art === "hinweis" ? "!" : "▫"}</span>
                      <span className="kal-next-t"><b>{n.titel}</b><span>{n.zeile}</span></span>
                      <span className="kal-next-d">{kurzTag(n.day)}</span>
                    </button>
                  ))}
                  {zeitraum && !bereich && <button type="button" className="btn btn-quiet zeitraum-start" onClick={() => starteZeitraum(selected)}>Mehrere Tage wählen</button>}
                </div>
              ) : zeitraum && !bereich ? (
                <button type="button" className="btn btn-quiet zeitraum-start" onClick={() => starteZeitraum(selected)}>
                  Mehrere Tage wählen
                </button>
              ) : undefined
            }
          />
          )
        }
        right={
          verschiebe ? (
            <section className="card kal-move">
              <span className="eyebrow">Verschieben</span>
              {geplantAm(verschiebe.day).map((x) => (
                <button key={x.id} type="button" className="kal-move-row" aria-pressed={verschiebe.id === x.id} onClick={() => setVerschiebe({ day: verschiebe.day, id: x.id })}>
                  <b>{x.sport_label || SPORTS[x.sport].label}</b>
                  <span>{x.time ? x.time.slice(0, 5) + " Uhr" : kurzTag(x.day)}</span>
                </button>
              ))}
              <p className="meta">{verschiebe.id ? "Tipp auf den neuen Tag" : "Welche Einheit?"}</p>
              <button type="button" className="btn btn-soft" onClick={() => setVerschiebe(null)}>Abbrechen</button>
            </section>
          ) : bereich ? (
            <ZeitraumLeiste
              von={bereich.von}
              bis={bereich.bis}
              today={today}
              data={data}
              onDone={() => {
                load();
                onChanged?.();
              }}
              onCancel={() => {
                setBereich(null);
                setAnker(null);
              }}
            />
          ) : (
          <Tagesblatt
            key={selected}
            day={selected}
            data={data}
            onChanged={load}
            kompakt={kompakt}
            termine={vorschau}
            intro={
              (dayBlock || hinweise.some((h) => h.day === selected)) && (
                <>
                  {hinweise.filter((h) => h.day === selected).map((h) => (
                    <div key={h.text} className="suggest suggest-warn"><span>{h.text}</span></div>
                  ))}
                  {dayBlock && (
                    <div className={"suggest " + dayBlock.tone}>
                      <span className="row-strong">{dayBlock.title}</span>
                      <span>{dayBlock.text}</span>
                      {dayBlock.rpe && <span>Anstrengung (1–10): {dayBlock.rpe}</span>}
                    </div>
                  )}
                </>
              )
            }
          />
          )
        }
      />
      )}
    </>
  );
}

// Training › Übersicht: eine Woche mit Punkten je Einheit (voll erledigt, hohl geplant), Tipp wählt den Tag
function WochenStreifen({ first, today, selected, punkte, onPick, onShift }: { first: string; today: string; selected: string; punkte: (day: string) => Punkt[]; onPick: (d: string) => void; onShift: (n: number) => void }) {
  const tage = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(first + "T12:00:00");
    d.setDate(d.getDate() + i);
    return isoDay(d);
  });
  const diese = tage.includes(today);
  const titel = diese ? "Diese Woche" : `${new Date(tage[0] + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" })} – ${new Date(tage[6] + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" })}`;
  const alle = tage.flatMap((d) => punkte(d));
  const erledigt = alle.filter((p) => p.filled).length;
  const geplant = alle.length - erledigt;
  return (
    <section className="card woche">
      <div className="woche-kopf">
        <button type="button" className="icon-btn" aria-label="Woche davor" onClick={() => onShift(-1)}>‹</button>
        <h2>{titel}</h2>
        <button type="button" className="icon-btn" aria-label="Woche danach" onClick={() => onShift(1)}>›</button>
        <Link href="/?kalender=1&von=training" className="sec-link woche-kal">Kalender <Icon name="weiter" size={14} /></Link>
      </div>
      <div className="woche-tage">
        {tage.map((d, i) => {
          const p = punkte(d);
          return (
            <button
              key={d}
              type="button"
              className={`woche-tag${d === today ? " is-heute" : ""}`}
              aria-pressed={d === selected}
              aria-label={`${WT[i]} ${Number(d.slice(8))}.${d === today ? ", heute" : ""}${p.length ? ", " + p.map((x) => SPORTS[x.sport].label + (x.filled ? "" : " geplant")).join(", ") : ", nichts"}`}
              onClick={() => onPick(d)}
            >
              <span className="woche-wt">{WT[i]}</span>
              <span className="woche-n">{Number(d.slice(8))}</span>
              <span className="mk-dots woche-dots" aria-hidden="true">
                {p.slice(0, 3).map((x) => <i key={x.key} style={{ borderColor: SPORTS[x.sport].color, background: x.filled ? SPORTS[x.sport].color : "transparent" }} />)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="meta">{erledigt} erledigt{geplant ? ` · ${geplant} geplant` : ""}</p>
    </section>
  );
}
