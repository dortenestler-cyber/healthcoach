"use client";

import Link from "next/link";
import TwoCol from "@/components/ui/TwoCol";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { meldeEintrag } from "@/lib/coachEintrag";
import { daysAgo, isoDay, longDate } from "@/lib/dates";
import { BLEEDING, LEVELS, PHASE_SYMPTOME, SIGNS, splitFrequent, SYMPTOMS } from "@/lib/catalog";
import { cycleToday, estWord, PHASES } from "@/lib/cycle";
import { symptomeUmTag } from "@/lib/zyklusAuswertung";
import { loadGarminCycles, mergeGarminCycles } from "@/lib/garminZyklus";
import { loadOvulation, withOvulation } from "@/lib/ovulation";
import { markAutoRows, type Diary } from "@/lib/insights";
import { OVULATION_SIGNS } from "@/lib/ovulation";
import { DEFAULT_HABITS, loadHabits, SAUNA_GAENGE, SAUNA_WANN, WANN_LABEL, type Habit, type HabitDetails, type SaunaDetails } from "@/lib/habits";
import PageHead from "@/components/PageHead";
import CheckinCard from "@/components/tagebuch/CheckinCard";
import AbschlussCard from "@/components/tagebuch/AbschlussCard";
import DayIntakes from "@/components/tagebuch/DayIntakes";
import FlashCounter from "@/components/tagebuch/FlashCounter";
import MuscleSection from "@/components/tagebuch/MuscleSection";
import KrankRow from "@/components/tagebuch/KrankRow";
import DrinkSection from "@/components/tagebuch/DrinkSection";
import WeightRow from "@/components/tagebuch/WeightRow";
import TrainingRow from "@/components/tagebuch/TrainingRow";
import { useFeatures } from "@/lib/prefs";
import { useBlatt } from "@/lib/useBlatt";
import EditSheet from "@/components/ui/EditSheet";
import { ErfassenGruppe, ErfassenZeile } from "@/components/ui/Erfassen";
import { BlutungBlatt, StaerkeBlatt, GewohnheitenBlatt } from "@/components/tagebuch/EintragBlaetter";
import Monatskalender from "@/components/kalender/Monatskalender";
import Icon from "@/components/ui/Icon";

type Entry = { day: string; bleeding: number; symptoms: Record<string, number>; influences: string[] };

const DAYS = 28; // letzte 4 Wochen: welche Symptome und Gewohnheiten oben stehen

const shift = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

// Tagebuch für heute oder einen vergangenen Tag: Check-in, Blutung, Symptome mit Hitzewallungen, Gewohnheiten, Einnahmen.
// Speichert jeden Tipp von selbst (Konzept docs/konzept-einfach.md, Paket 7, Logbuch 25.11.), ohne Knopf.
// Hier wird alles eingetragen; Heute zeigt nur, was offen ist. Vergangene Perioden trägst du auf der Seite Zyklus nach.
// Dazu vergangene Perioden schnell nachtragen.
export default function TagebuchView({ initial, abschluss }: { initial?: string; abschluss?: boolean }) {
  const today = isoDay();
  // Tagesabschluss: über die Mitteilung am Abend oder heute ab 18 Uhr
  const [evening, setEvening] = useState(!!abschluss);
  useEffect(() => {
    if (new Date().getHours() >= 18) setEvening(true);
    if (abschluss) setTimeout(() => document.getElementById("abschluss")?.scrollIntoView({ block: "start" }), 300);
  }, [abschluss]);
  const [day, setDay] = useState(initial && /^\d{4}-\d{2}-\d{2}$/.test(initial) && initial <= today ? initial : today);
  const feat = useFeatures();
  const [bleeding, setBleeding] = useState(0);
  const [symptoms, setSymptoms] = useState<Record<string, number>>({});
  const [influences, setInfluences] = useState<string[]>([]);
  const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
  const [details, setDetails] = useState<HabitDetails>({});
  const [detailsNote, setDetailsNote] = useState("");
  const [history, setHistory] = useState<Entry[]>([]);
  const [status, setStatus] = useState<"" | "speichert" | "gespeichert">("");
  const [dirty, setDirty] = useState(false);
  const [blatt, setBlatt] = useState(false); // Monat als Blatt zum Tag wählen
  const [zDiary, setZDiary] = useState<Diary[] | null>(null); // mit Garmin-Zyklen und Eisprung-Zeichen, für die Phase
  const [error, setError] = useState("");
  const [ovSigns, setOvSigns] = useState<string[]>([]);
  const [ovReady, setOvReady] = useState(false); // Spalte ovulation_signs vorhanden
  // Sport und Stress aus Garmin (garmin-sync): gesetzt und von dir abgewählt, erst nach der Migration
  const [autoSet, setAutoSet] = useState<string[]>([]);
  const [autoOff, setAutoOff] = useState<string[]>([]);
  const [autoReady, setAutoReady] = useState(false);
  const [blatt2, setBlatt2] = useState<null | "blutung" | "symptome" | "anzeichen" | "gewohnheiten">(null);

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [h, d] = await Promise.all([
      sb.from("diary_entries").select("day, bleeding, symptoms, influences").gte("day", isoDay(daysAgo(200))).order("day"), // gut 6 Monate: Phasen im Blatt und „oft um diesen Zyklustag“
      sb.from("diary_entries").select("day, bleeding, symptoms, influences").eq("day", day).maybeSingle(),
    ]);
    if (h.error || d.error) {
      setError("Tagebuch konnte nicht geladen werden: " + (h.error ?? d.error)?.message);
      return;
    }
    setHistory((h.data ?? []) as Entry[]);
    // Phase wie auf der Seite Zyklus: Tagebuch, Lücken aus Garmin, Eisprung-Zeichen
    Promise.all([loadGarminCycles(sb, isoDay(daysAgo(200))), loadOvulation(sb, isoDay(daysAgo(200)))])
      .then(([gc, ov]) => setZDiary(withOvulation(mergeGarminCycles(markAutoRows(((h.data ?? []) as Entry[]).map((e) => ({ ...e, symptoms: e.symptoms ?? {}, influences: e.influences ?? [] })) as (Diary & { manual?: boolean })[]), gc), ov)))
      .catch(() => setZDiary(null));
    const t = d.data as Entry | null;
    setBleeding(t?.bleeding ?? 0);
    setSymptoms(t?.symptoms ?? {});
    setInfluences(t?.influences ?? []);
    // Gewohnheiten-Liste und Details (Details erst nach der Migration, sonst leer)
    loadHabits(sb).then(setHabits).catch(() => undefined);
    const det = await sb.from("diary_entries").select("habit_details").eq("day", day).maybeSingle();
    setDetails(det.error ? {} : (((det.data as { habit_details?: HabitDetails } | null)?.habit_details ?? {}) as HabitDetails));
    // Eisprung-Zeichen erst nach der Migration (Daten), sonst ausgeblendet
    const ov = await sb.from("diary_entries").select("ovulation_signs").eq("day", day).maybeSingle();
    setOvReady(!ov.error);
    setOvSigns(ov.error ? [] : ((ov.data as { ovulation_signs?: string[] } | null)?.ovulation_signs ?? []));
    const au = await sb.from("diary_entries").select("auto_set, auto_off").eq("day", day).maybeSingle();
    const ad = au.error ? null : (au.data as { auto_set?: string[]; auto_off?: string[] } | null);
    setAutoReady(!au.error);
    setAutoSet(ad?.auto_set ?? []);
    setAutoOff(ad?.auto_off ?? []);
    setStatus("");
    setDirty(false);
  }, [day]);

  useEffect(() => {
    load();
  }, [load]);

  const changed = () => setDirty(true);
  useBlatt("symptome", () => setBlatt2("symptome"));
  useBlatt("blutung", () => setBlatt2("blutung"));
  useBlatt("gewohnheiten", () => setBlatt2("gewohnheiten"));
  const setLevel = (key: string, v: number) => {
    setSymptoms((s) => ({ ...s, [key]: v }));
    changed();
  };
  const toggleHabit = (key: string) => {
    const on = influences.includes(key);
    setInfluences(on ? influences.filter((x) => x !== key) : [...influences, key]);
    if (on && autoSet.includes(key)) {
      setAutoSet(autoSet.filter((x) => x !== key));
      setAutoOff([...new Set([...autoOff, key])]);
    }
    if (!on) setAutoOff(autoOff.filter((x) => x !== key));
    changed();
  };
  const zusammen = (liste: { key: string; label: string }[], werte: Record<string, number>) => {
    const an = liste.filter((x) => (werte[x.key] ?? 0) > 0);
    return an.length ? an.map((x) => `${x.label} ${LEVELS[werte[x.key]]}`).join(", ") : "Keine";
  };
  const setSauna = (patch: Partial<SaunaDetails>) => {
    setDetails((d) => ({ ...d, sauna: { ...(d.sauna ?? {}), ...patch } }));
    changed();
  };
  // Tag wechseln: Offenes vorher speichern
  const go = async (d: string) => {
    if (d === day || d > today) return;
    if (dirty) await save();
    setDay(d);
  };

  const save = async () => {
    const sb = supabase();
    if (!sb) return;
    if (timer.current) clearTimeout(timer.current);
    setDirty(false);
    setStatus("speichert");
    const clean = Object.fromEntries(Object.entries(symptoms).filter(([, v]) => v > 0));
    const { error: e } = await sb
      .from("diary_entries")
      .upsert({ day, bleeding, symptoms: clean, influences, updated_at: new Date().toISOString() }, { onConflict: "user_id,day" });
    if (e) {
      setError("Eintrag konnte nicht gespeichert werden: " + e.message);
      setStatus("");
      setDirty(true);
      return;
    }
    // Details nur für eingetragene Gewohnheiten speichern. Fehlt die Spalte noch, bleibt der Eintrag trotzdem gespeichert.
    const keep: HabitDetails = Object.fromEntries(Object.entries(details).filter(([k]) => influences.includes(k)));
    const d2 = await sb.from("diary_entries").update({ habit_details: keep }).eq("day", day);
    setError("");
    if (autoReady) {
      // Gespeichert ist es dein eigener Eintrag; abgewählte Garmin-Gewohnheiten setzt die App für diesen Tag nicht wieder
      const a2 = await sb.from("diary_entries").update({ auto_set: autoSet.filter((k) => influences.includes(k)), auto_off: autoOff, manual: true }).eq("day", day);
      if (a2.error) setError("Garmin-Gewohnheiten konnten nicht gespeichert werden: " + a2.error.message);
    }
    if (ovReady) {
      const o2 = await sb.from("diary_entries").update({ ovulation_signs: ovSigns }).eq("day", day);
      if (o2.error) setError("Eisprung-Zeichen konnten nicht gespeichert werden: " + o2.error.message);
    }
    setDetailsNote(d2.error ? "Die Sauna-Details werden gespeichert, sobald die Datenbank aktualisiert ist (PR mit Migration)." : "");
    setStatus("gespeichert");
    // Neu eingetragene Gewohnheiten und Symptome: der Coach prüft, ob es dazu ein eigenes Muster gibt
    const vorher = history.find((x) => x.day === day);
    for (const k of influences.filter((i) => !(vorher?.influences ?? []).includes(i)).slice(0, 2)) meldeEintrag(k, day);
    for (const k of Object.keys(clean).filter((x) => !((vorher?.symptoms ?? {})[x] > 0)).slice(0, 1)) meldeEintrag("s_" + k, day);
    // Nur die Liste der letzten Wochen nachführen, die Auswahl bleibt, wie sie ist (weitere Tipps laufen weiter)
    setHistory((h) => [...h.filter((x) => x.day !== day), { day, bleeding, symptoms: clean, influences }]);
  };

  // Von selbst speichern: kurz nach dem letzten Tipp
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    if (!dirty) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => saveRef.current(), 600);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [dirty, bleeding, symptoms, influences, details, ovSigns, autoSet, autoOff]);

  // Oben die genutzten (letzte 4 Wochen)
  const seit = isoDay(daysAgo(DAYS - 1));
  const recent = history.filter((e) => e.day >= seit); // Rest unter „Weitere anzeigen“ (Sammelliste 5e)
  const usedSym = new Set<string>([...Object.keys(symptoms).filter((k) => symptoms[k] > 0), ...recent.flatMap((e) => Object.keys(e.symptoms ?? {}).filter((k) => (e.symptoms[k] ?? 0) > 0))]);
  // Passt zu jetzt (Wunsch der Nutzerin 25.11.): eigene Muster um diesen Zyklustag zuerst, dann typisch für die Phase
  const ct = zDiary ? cycleToday(day, zDiary) : null;
  const eigeneJetzt = ct?.cycleDay ? symptomeUmTag(zDiary!, ct.cycleDay) : [];
  const jetztKeys = [...eigeneJetzt, ...(ct?.phase ? PHASE_SYMPTOME[ct.phase] : []).filter((k) => !eigeneJetzt.includes(k))].filter((k) => SYMPTOMS.some((x) => x.key === k)).slice(0, 6);
  const jetzt = jetztKeys.map((k) => SYMPTOMS.find((x) => x.key === k)!);
  const symSplit = splitFrequent(SYMPTOMS.filter((x) => !jetztKeys.includes(x.key)), usedSym);
  const signSplit = splitFrequent(SIGNS, usedSym);
  const hatSym = SYMPTOMS.some((x) => (symptoms[x.key] ?? 0) > 0);
  const hatSign = SIGNS.some((x) => (symptoms[x.key] ?? 0) > 0);
  const usedHab = new Set<string>([...influences, ...recent.flatMap((e) => e.influences ?? [])]);
  const habSplit = splitFrequent(habits.filter((h) => h.on || influences.includes(h.key)), usedHab);

  return (
    <>
      <PageHead title="Tagebuch" kalender="tagebuch" />
      {error && <p className="alert" role="alert">{error}</p>}

      <div className="day-nav">
        <button type="button" className="btn btn-soft btn-44" aria-label="Vorheriger Tag" onClick={() => go(shift(day, -1))}>‹</button>
        <button type="button" className="input tb-datum" aria-label={`${longDate(new Date(day + "T12:00:00"))}, anderen Tag wählen`} onClick={() => setBlatt(true)}>
          {longDate(new Date(day + "T12:00:00"))}
        </button>
        <button type="button" className="btn btn-soft btn-44" aria-label="Nächster Tag" disabled={day >= today} onClick={() => go(shift(day, 1))}>›</button>
      </div>
      <div className="tb-status-zeile">
        {day !== today ? (
          <button type="button" className="btn btn-link btn-44" onClick={() => go(today)}>Zurück zu heute</button>
        ) : <span />}
        <span className="meta tb-status" role="status" aria-live="polite">
          {status === "speichert" || dirty ? "Speichert …" : status === "gespeichert" ? <><Icon name="haken" size={14} /> Gespeichert</> : ""}
        </span>
      </div>
      <EditSheet title="Tag wählen" open={blatt} onClose={() => setBlatt(false)} instant>
        <Monatskalender
          today={today}
          diary={history}
          ebenen={["zyklus", "symptome"]}
          merken="tagebuch-blatt"
          selected={day}
          maxForward={0}
          onPick={(d) => {
            if (d > today) return;
            setBlatt(false);
            go(d);
          }}
        />
      </EditSheet>

      <TwoCol
        left={
          <>
      {evening && day === today && <AbschlussCard key={"a" + day} day={day} />}
      <CheckinCard key={"c" + day} day={day} isToday={day === today} onSymptoms={load} />

      <ErfassenGruppe titel="Körper">
        <ErfassenZeile
          icon="tropfen"
          ton="blutung"
          titel="Blutung"
          text={[bleeding > 0 ? BLEEDING[bleeding] : "", feat.zyklus && ct?.phase && ct.cycleDay !== null ? `Zyklustag ${ct.cycleDay} · ${PHASES[ct.phase].label}${ct.phase === "menstruation" && bleeding > 0 ? "" : " " + estWord(ct)}` : ""].filter(Boolean).join(" · ") || "Keine"}
          rechts={bleeding > 0 ? "weiter" : "leer"}
          onClick={() => setBlatt2("blutung")}
        />
        <ErfassenZeile icon="warnung" ton="warnung" titel="Symptome" text={zusammen(SYMPTOMS, symptoms)} rechts={hatSym ? "weiter" : "leer"} onClick={() => setBlatt2("symptome")} />
        <ErfassenZeile icon="puls" ton="warnung" titel="Anzeichen" text={zusammen(SIGNS, symptoms)} rechts={hatSign ? "weiter" : "leer"} onClick={() => setBlatt2("anzeichen")} />
        {feat.perimenopause && <FlashCounter key={"f" + day} day={day} />}
        <WeightRow key={"w" + day} day={day} />
      </ErfassenGruppe>
      {feat.zyklus && <Link href="/zyklus#perioden" className="settings-link">Frühere Perioden nachtragen <Icon name="weiter" size={14} /></Link>}

      <BlutungBlatt
        open={blatt2 === "blutung"}
        onClose={() => setBlatt2(null)}
        value={bleeding}
        onChange={(v) => { setBleeding(v); changed(); }}
        eisprung={feat.zyklus && ovReady ? { optionen: OVULATION_SIGNS.map((o) => ({ key: o.key, label: o.label })), gewaehlt: ovSigns, onChange: (k) => { setOvSigns(k); changed(); }, hinweis: ct?.phase === "eisprung" ? "Eisprung-Zeichen · du bist im Eisprung-Fenster (geschätzt)" : "Eisprung-Zeichen (wenn du eines bemerkst)" } : undefined}
      />
      <StaerkeBlatt
        titel="Symptome"
        open={blatt2 === "symptome"}
        onClose={() => setBlatt2(null)}
        jetzt={jetzt}
        jetztLabel={`Passt zu jetzt${ct?.phase ? " · " + PHASES[ct.phase].label : ""}`}
        haeufig={symSplit.top}
        weitere={symSplit.rest}
        werte={symptoms}
        onChange={setLevel}
      />
      <StaerkeBlatt titel="Anzeichen" open={blatt2 === "anzeichen"} onClose={() => setBlatt2(null)} haeufig={signSplit.top} weitere={signSplit.rest} werte={symptoms} onChange={setLevel} />
      <GewohnheitenBlatt
        open={blatt2 === "gewohnheiten"}
        onClose={() => setBlatt2(null)}
        optionen={habSplit.top.map((h) => ({ key: h.key, label: h.label + (autoSet.includes(h.key) && influences.includes(h.key) ? " · aus Garmin" : "") }))}
        weitere={habSplit.rest.map((h) => ({ key: h.key, label: h.label }))}
        gewaehlt={influences}
        onToggle={toggleHabit}
        details={details}
        onSauna={setSauna}
        hinweis={detailsNote}
      />

          </>
        }
        right={
          <>
      <ErfassenGruppe titel="Tag">
        <DrinkSection key={"d" + day} day={day} />
        <TrainingRow key={"t" + day} day={day} />
        <ErfassenZeile
          icon="ziel"
          titel="Gewohnheiten"
          text={influences.length ? influences.map((k) => habits.find((h) => h.key === k)?.label ?? k).join(", ") : "Nichts eingetragen"}
          rechts={influences.length ? "weiter" : "leer"}
          onClick={() => setBlatt2("gewohnheiten")}
        />
      </ErfassenGruppe>
      <Link href="/einstellungen/gewohnheiten" className="settings-link">Gewohnheiten verwalten <Icon name="weiter" size={14} /></Link>

      <ErfassenGruppe titel="Gesundheit">
        <DayIntakes key={"i" + day} day={day} />
        {feat.muskeln && <MuscleSection key={"m" + day} day={day} />}
        <KrankRow />
      </ErfassenGruppe>

      <Link href="/?kalender=1&von=tagebuch" className="card card-link-row">
        <span className="stack">
          <span className="row-strong">Verlauf im Kalender</span>
        </span>
        <span aria-hidden="true"><Icon name="weiter" size={18} /></span>
      </Link>
          </>
        }
      />
    </>
  );
}
