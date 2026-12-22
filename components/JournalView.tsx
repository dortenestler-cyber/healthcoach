"use client";

import Link from "next/link";
import TwoCol from "@/components/ui/TwoCol";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { meldeEintrag } from "@/lib/coachEintrag";
import { daysAgo, isoDay, longDate, shortDate } from "@/lib/dates";
import { BLEEDING, PHASE_SYMPTOME, SIGNS, splitFrequent, SYMPTOMS, LEVELS } from "@/lib/catalog";
import { cycleToday, estWord, PHASES } from "@/lib/cycle";
import { symptomeUmTag } from "@/lib/zyklusAuswertung";
import { loadGarminCycles, mergeGarminCycles } from "@/lib/garminZyklus";
import { loadOvulation, OVULATION_SIGNS, withOvulation } from "@/lib/ovulation";
import { markAutoRows, type Diary } from "@/lib/insights";
import { DEFAULT_HABITS, loadHabits, SAUNA_GAENGE, SAUNA_WANN, WANN_LABEL, type Habit, type HabitDetails, type SaunaDetails } from "@/lib/habits";
import { antwortenAus, GRUPPEN, gruppeVon, influencesAus, tagesStand, ZAHL_GEWOHNHEITEN, type Antworten, type Gruppe } from "@/lib/journal";
import { useDrinks } from "@/lib/useDrinks";
import CheckinCard from "@/components/tagebuch/CheckinCard";
import YesterdaySymptoms from "@/components/tagebuch/YesterdaySymptoms";
import AbschlussCard from "@/components/tagebuch/AbschlussCard";
import DayIntakes from "@/components/tagebuch/DayIntakes";
import FlashCounter from "@/components/tagebuch/FlashCounter";
import MuscleSection from "@/components/tagebuch/MuscleSection";
import DrinkSection from "@/components/tagebuch/DrinkSection";
import WeightRow from "@/components/tagebuch/WeightRow";
import TrainingRow from "@/components/tagebuch/TrainingRow";
import { useFeatures } from "@/lib/prefs";
import { useBlatt } from "@/lib/useBlatt";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl from "@/components/ui/ChipWahl";
import { ErfassenZeile } from "@/components/ui/Erfassen";
import { BlutungBlatt, StaerkeBlatt } from "@/components/tagebuch/EintragBlaetter";
import Monatskalender from "@/components/kalender/Monatskalender";
import Wochenleiste from "@/components/journal/Wochenleiste";
import Dreifach from "@/components/journal/Dreifach";
import AlkoholBlatt from "@/components/journal/AlkoholBlatt";
import Icon, { type IconName } from "@/components/ui/Icon";

type Entry = { day: string; bleeding: number; symptoms: Record<string, number>; influences: string[]; habit_answers?: Antworten | null };

const DAYS = 28; // letzte 4 Wochen: welche Symptome oben stehen

const shift = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const HABIT_ICON: Record<string, IconName> = { sauna: "sun", alkohol: "wein", koffein_nach_14: "tasse", stress: "puls", sport: "kettlebell", wenig_trinken: "glas", schwitzen: "tropfen", krank: "warnung", pms: "zyklus" };
const HABIT_TON: Record<string, "erholung" | "zyklus" | "training" | "warnung" | "wasser" | "neutral"> = { sauna: "warnung", koffein_nach_14: "neutral", stress: "neutral", sport: "training", wenig_trinken: "wasser", schwitzen: "wasser", krank: "warnung", pms: "zyklus" };

// Journal (ersetzt das Tagebuch, Konzept journal-bevel): Wochenleiste, Gruppen mit einer Zeile je Frage.
// Ja/Nein-Fragen sind Dreifach-Schalter (✕ · – · ✓), „Nein“ ist eine echte Antwort (diary_entries.habit_answers).
// Zahl-Zeilen öffnen ihr Blatt. Jeder Tipp speichert von selbst, ohne Knopf.
export default function JournalView({ initial, abschluss }: { initial?: string; abschluss?: boolean }) {
  const today = isoDay();
  const [evening, setEvening] = useState(!!abschluss);
  useEffect(() => {
    if (new Date().getHours() >= 18) setEvening(true);
    if (abschluss) setTimeout(() => document.getElementById("abschluss")?.scrollIntoView({ block: "start" }), 300);
  }, [abschluss]);
  const [day, setDay] = useState(initial && /^\d{4}-\d{2}-\d{2}$/.test(initial) && initial <= today ? initial : today);
  const feat = useFeatures();
  const [bleeding, setBleeding] = useState(0);
  const [symptoms, setSymptoms] = useState<Record<string, number>>({});
  const [antworten, setAntworten] = useState<Antworten>({});
  const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
  const [details, setDetails] = useState<HabitDetails>({});
  const [history, setHistory] = useState<Entry[]>([]);
  const [status, setStatus] = useState<"" | "speichert" | "gespeichert">("");
  const [dirty, setDirty] = useState(false);
  const [monat, setMonat] = useState(false);
  const [menue, setMenue] = useState(false);
  const [zDiary, setZDiary] = useState<Diary[] | null>(null);
  const [error, setError] = useState("");
  const [ovSigns, setOvSigns] = useState<string[]>([]);
  const [ovReady, setOvReady] = useState(false);
  const [autoSet, setAutoSet] = useState<string[]>([]);
  const [autoOff, setAutoOff] = useState<string[]>([]);
  const [autoReady, setAutoReady] = useState(false);
  const [blatt2, setBlatt2] = useState<null | "blutung" | "symptome" | "anzeichen" | "alkohol" | "sauna" | "eisprung">(null);
  const drinks = useDrinks(day);

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [h, d] = await Promise.all([
      sb.from("diary_entries").select("day, bleeding, symptoms, influences, habit_answers").gte("day", isoDay(daysAgo(200))).order("day"),
      sb.from("diary_entries").select("day, bleeding, symptoms, influences, habit_answers").eq("day", day).maybeSingle(),
    ]);
    if (h.error || d.error) {
      setError("Journal konnte nicht geladen werden: " + (h.error ?? d.error)?.message);
      return;
    }
    setHistory((h.data ?? []) as Entry[]);
    Promise.all([loadGarminCycles(sb, isoDay(daysAgo(200))), loadOvulation(sb, isoDay(daysAgo(200)))])
      .then(([gc, ov]) => setZDiary(withOvulation(mergeGarminCycles(markAutoRows(((h.data ?? []) as Entry[]).map((e) => ({ ...e, symptoms: e.symptoms ?? {}, influences: e.influences ?? [] })) as (Diary & { manual?: boolean })[]), gc), ov)))
      .catch(() => setZDiary(null));
    const t = d.data as Entry | null;
    setBleeding(t?.bleeding ?? 0);
    setSymptoms(t?.symptoms ?? {});
    setAntworten(antwortenAus(t?.habit_answers, t?.influences));
    loadHabits(sb).then(setHabits).catch(() => undefined);
    const det = await sb.from("diary_entries").select("habit_details").eq("day", day).maybeSingle();
    setDetails(det.error ? {} : (((det.data as { habit_details?: HabitDetails } | null)?.habit_details ?? {}) as HabitDetails));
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
  useBlatt("gewohnheiten", () => document.getElementById("jr-tagsueber")?.scrollIntoView({ block: "start" }));
  const setLevel = (key: string, v: number) => {
    setSymptoms((s) => ({ ...s, [key]: v }));
    changed();
  };
  // Antwort setzen; gleiche Antwort noch einmal = zurück auf „nicht beantwortet“
  const antworte = (key: string, v: boolean | undefined) => {
    setAntworten((a) => {
      const n = { ...a };
      if (v === undefined || n[key] === v) delete n[key];
      else n[key] = v;
      return n;
    });
    if (v !== true && autoSet.includes(key)) {
      setAutoSet(autoSet.filter((x) => x !== key));
      setAutoOff([...new Set([...autoOff, key])]);
    }
    if (v === true) setAutoOff(autoOff.filter((x) => x !== key));
    changed();
  };
  const setSauna = (patch: Partial<SaunaDetails>) => {
    setDetails((d) => ({ ...d, sauna: { ...(d.sauna ?? {}), ...patch } }));
    changed();
  };
  const go = async (d: string) => {
    if (d === day || d > today) return;
    if (dirty) await save();
    setDay(d);
  };

  const influences = influencesAus(antworten);
  const save = async () => {
    const sb = supabase();
    if (!sb) return;
    if (timer.current) clearTimeout(timer.current);
    setDirty(false);
    setStatus("speichert");
    const clean = Object.fromEntries(Object.entries(symptoms).filter(([, v]) => v > 0));
    const { error: e } = await sb
      .from("diary_entries")
      .upsert({ day, bleeding, symptoms: clean, influences, habit_answers: antworten, updated_at: new Date().toISOString() }, { onConflict: "user_id,day" });
    if (e) {
      setError("Eintrag konnte nicht gespeichert werden: " + e.message);
      setStatus("");
      setDirty(true);
      return;
    }
    const keep: HabitDetails = Object.fromEntries(Object.entries(details).filter(([k]) => influences.includes(k)));
    await sb.from("diary_entries").update({ habit_details: keep }).eq("day", day);
    setError("");
    if (autoReady) {
      const a2 = await sb.from("diary_entries").update({ auto_set: autoSet.filter((k) => influences.includes(k)), auto_off: autoOff, manual: true }).eq("day", day);
      if (a2.error) setError("Garmin-Gewohnheiten konnten nicht gespeichert werden: " + a2.error.message);
    }
    if (ovReady) {
      const o2 = await sb.from("diary_entries").update({ ovulation_signs: ovSigns }).eq("day", day);
      if (o2.error) setError("Eisprung-Zeichen konnten nicht gespeichert werden: " + o2.error.message);
    }
    setStatus("gespeichert");
    const vorher = history.find((x) => x.day === day);
    for (const k of influences.filter((i) => !(vorher?.influences ?? []).includes(i)).slice(0, 2)) meldeEintrag(k, day);
    for (const k of Object.keys(clean).filter((x) => !((vorher?.symptoms ?? {})[x] > 0)).slice(0, 1)) meldeEintrag("s_" + k, day);
    setHistory((h) => [...h.filter((x) => x.day !== day), { day, bleeding, symptoms: clean, influences, habit_answers: antworten }]);
  };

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
  }, [dirty, bleeding, symptoms, antworten, details, ovSigns, autoSet, autoOff]);

  // Alkohol: Zahl-Zeile über das Getränke-Protokoll, die Antwort „Alkohol“ folgt der Zahl
  const alkoholRows = drinks.rows.filter((r) => r.kind === "alkohol");
  const alkoholZahl = alkoholRows.reduce((s, r) => s + Number(r.amount), 0);
  const setzeAlkohol = async (n: number) => {
    for (const r of alkoholRows) await drinks.remove(r.id);
    if (n > 0) await drinks.add("alkohol", n);
    setAntworten((a) => ({ ...a, alkohol: n > 0 }));
    changed();
  };
  const alkoholAntwort = alkoholZahl > 0 ? true : antworten.alkohol;
  const zahlText = (n: number) => String(n).replace(".", ",");

  // Auswahl und Phase
  const seit = isoDay(daysAgo(DAYS - 1));
  const recent = history.filter((e) => e.day >= seit);
  const usedSym = new Set<string>([...Object.keys(symptoms).filter((k) => symptoms[k] > 0), ...recent.flatMap((e) => Object.keys(e.symptoms ?? {}).filter((k) => (e.symptoms[k] ?? 0) > 0))]);
  const ct = zDiary ? cycleToday(day, zDiary) : null;
  const eigeneJetzt = ct?.cycleDay ? symptomeUmTag(zDiary!, ct.cycleDay) : [];
  const jetztKeys = [...eigeneJetzt, ...(ct?.phase ? PHASE_SYMPTOME[ct.phase] : []).filter((k) => !eigeneJetzt.includes(k))].filter((k) => SYMPTOMS.some((x) => x.key === k)).slice(0, 6);
  const jetzt = jetztKeys.map((k) => SYMPTOMS.find((x) => x.key === k)!);
  const symSplit = splitFrequent(SYMPTOMS.filter((x) => !jetztKeys.includes(x.key)), usedSym);
  const signSplit = splitFrequent(SIGNS, usedSym);
  const hatSym = SYMPTOMS.some((x) => (symptoms[x.key] ?? 0) > 0);
  const hatSign = SIGNS.some((x) => (symptoms[x.key] ?? 0) > 0);
  const zusammen = (liste: { key: string; label: string }[]) => {
    const an = liste.filter((x) => (symptoms[x.key] ?? 0) > 0);
    return an.length ? an.map((x) => `${x.label} ${LEVELS[symptoms[x.key]]}`).join(", ") : "Keine";
  };

  // Fragen als Dreifach-Schalter: eingeblendete Gewohnheiten (und schon beantwortete), dazu Krank und, nur in der Phase, prämenstruelle Symptome
  const zeigePms = feat.zyklus && (ct?.phase === "luteal-spaet" || antworten.pms !== undefined);
  const gewohnheiten = habits.filter((h) => !ZAHL_GEWOHNHEITEN.includes(h.key) && (h.on || antworten[h.key] !== undefined));
  // Für die Wochenleiste zählen nur die Schalter (Alkohol und die übrigen Zeilen nicht)
  const schalterFragen = [...gewohnheiten.map((h) => h.key), "krank"];
  const fragenFuer = (d: string, a: Antworten) => (feat.zyklus && (a.pms !== undefined || (zDiary && cycleToday(d, zDiary).phase === "luteal-spaet")) ? [...schalterFragen, "pms"] : schalterFragen);
  const schalter = (key: string, label: string, icon?: IconName, ton?: "erholung" | "zyklus" | "training" | "warnung" | "wasser" | "neutral") => {
    const aus = autoSet.includes(key) && antworten[key] === true;
    return <Dreifach key={key} label={label} icon={icon ?? HABIT_ICON[key] ?? "ziel"} ton={ton ?? HABIT_TON[key] ?? "neutral"} wert={antworten[key]} hinweis={aus ? "aus Garmin" : undefined} onChange={(v) => antworte(key, v)} />;
  };
  const saunaRow = antworten.sauna === true && (
    <ErfassenZeile key="sauna-details" icon="sun" ton="warnung" titel="Sauna · Details" text={[details.sauna?.gaenge ? `${details.sauna.gaenge} Gänge` : "", details.sauna?.wann ? WANN_LABEL[details.sauna.wann] : "", details.sauna?.kaeltebecken ? "Kältebecken" : ""].filter(Boolean).join(" · ") || "Gänge, Wann, Kältebecken"} onClick={() => setBlatt2("sauna")} />
  );
  const habitZeilen = (g: Gruppe) => gewohnheiten.filter((h) => gruppeVon(h.key) === g).flatMap((h) => [schalter(h.key, h.label), h.key === "sauna" ? saunaRow : null]);

  const stand = (d: string) => {
    const e = d === day ? { habit_answers: antworten, influences, bleeding, symptoms } : history.find((x) => x.day === d);
    if (!e) return "leer" as const;
    const a = antwortenAus(e.habit_answers, e.influences);
    return tagesStand(a, fragenFuer(d, a));
  };

  const dayDate = new Date(day + "T12:00:00");
  const monatsName = dayDate.toLocaleDateString("de-DE", { month: "short", year: "numeric" });

  const gruppe = (g: Gruppe, inhalt: React.ReactNode[]) => {
    const da = inhalt.filter(Boolean);
    return da.length ? (
      <section className="jr-gruppe" key={g} id={"jr-" + g}>
        <h2 className="jr-gruppe-kopf">{GRUPPEN.find((x) => x.key === g)!.label}</h2>
        <div className="jr-liste">{da}</div>
      </section>
    ) : null;
  };

  const morgens = gruppe("morgens", [
    <CheckinCard key={"c" + day} day={day} isToday={day === today} onSymptoms={load} ohneGruppe />,
    <WeightRow key={"w" + day} day={day} />,
    <DayIntakes key={"i" + day} day={day} />,
    ...habitZeilen("morgens"),
  ]);
  const tagsueber = gruppe("tagsueber", [
    <ErfassenZeile key="alk" icon="wein" ton="warnung" titel="Alkohol" wert={alkoholAntwort === undefined ? "–" : `${zahlText(alkoholZahl)} ${alkoholZahl === 1 ? "Getränk" : "Getränke"}`} onClick={() => setBlatt2("alkohol")} />,
    <DrinkSection key={"d" + day} day={day} />,
    <TrainingRow key={"t" + day} day={day} />,
    ...habitZeilen("tagsueber"),
  ]);
  const abends = gruppe("abends", [evening && day === today ? <AbschlussCard key={"a" + day} day={day} /> : null, ...habitZeilen("abends")]);
  const koerper = gruppe("koerper", [
    <ErfassenZeile
      key="periode"
      icon="tropfen"
      ton="blutung"
      titel="Periode"
      text={feat.zyklus && ct?.phase && ct.cycleDay !== null ? `Zyklustag ${ct.cycleDay} · ${PHASES[ct.phase].label}${ct.phase === "menstruation" && bleeding > 0 ? "" : " " + estWord(ct)}` : undefined}
      wert={bleeding > 0 ? BLEEDING[bleeding] : "–"}
      onClick={() => setBlatt2("blutung")}
    />,
    schalter("krank", "Krank"),
    zeigePms ? schalter("pms", "Prämenstruelle Symptome") : null,
    feat.zyklus && ovReady && (ct?.phase === "eisprung" || ovSigns.length > 0) ? (
      <ErfassenZeile key="eisprung" icon="zyklus" ton="zyklus" titel="Eisprung-Zeichen" wert={ovSigns.length ? String(ovSigns.length) : "–"} onClick={() => setBlatt2("eisprung")} />
    ) : null,
    <ErfassenZeile key="sym" icon="warnung" ton="warnung" titel="Symptome" text={hatSym ? zusammen(SYMPTOMS) : undefined} wert={hatSym ? undefined : "–"} rechts="weiter" onClick={() => setBlatt2("symptome")} />,
    <ErfassenZeile key="anz" icon="puls" ton="warnung" titel="Anzeichen" text={hatSign ? zusammen(SIGNS) : undefined} wert={hatSign ? undefined : "–"} rechts="weiter" onClick={() => setBlatt2("anzeichen")} />,
    feat.perimenopause ? <FlashCounter key={"f" + day} day={day} /> : null,
    feat.muskeln ? <MuscleSection key={"m" + day} day={day} /> : null,
  ]);

  // Nur die Ja/Nein-Antworten von gestern, schon beantwortete Fragen bleiben unverändert
  const gesternTag = shift(day, -1);
  const gestern = (() => {
    const e = history.find((x) => x.day === gesternTag);
    if (!e) return null;
    const a = antwortenAus(e.habit_answers, e.influences);
    for (const k of ["krank", ...ZAHL_GEWOHNHEITEN]) delete a[k];
    return Object.keys(a).length ? a : null;
  })();
  const kopiereGestern = () => {
    if (!gestern) return;
    setAntworten({ ...gestern, ...antworten });
    changed();
  };

  const heute = day === today;
  return (
    <>
      <header className="jr-kopf">
        <div className="jr-aktionen">
          <Link href="/tagebuch/einblicke" className="jr-pille"><Icon name="stern" size={16} />Einblicke</Link>
          <button type="button" className="jr-rund" aria-label="Mehr" onClick={() => setMenue(true)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
          </button>
        </div>
        <h1 className="page-title">Journal</h1>
        <button type="button" className="jr-monat" aria-label={`${monatsName}, anderen Tag wählen`} onClick={() => setMonat(true)}>{monatsName}</button>
      </header>
      {error && <p className="alert" role="alert">{error}</p>}

      <Wochenleiste day={day} today={today} stand={stand} onPick={go} />

      <div className="jr-titel-zeile">
        <h2 className="jr-titel">{heute ? "Heutige Einträge" : `Einträge vom ${shortDate(dayDate)}`}</h2>
        <span className="meta tb-status" role="status" aria-live="polite">
          {status === "speichert" || dirty ? "Speichert …" : status === "gespeichert" ? <><Icon name="haken" size={14} /> Gespeichert</> : ""}
        </span>
      </div>
      <p className="jr-satz">{heute ? "Deine Einträge von heute gehen morgen in die Einblicke ein." : "Nachträge gehen in die Einblicke ein."}</p>

      <TwoCol
        left={<>{day === today && <YesterdaySymptoms day={day} onChanged={load} />}{morgens}{tagsueber}</>}
        right={<>{abends}{koerper}</>}
      />

      <button type="button" className="jr-kopieren" disabled={!gestern} onClick={kopiereGestern}>
        Einträge von gestern kopieren
      </button>

      <AlkoholBlatt open={blatt2 === "alkohol"} onClose={() => setBlatt2(null)} wert={alkoholZahl} onChange={setzeAlkohol} />
      <BlutungBlatt
        open={blatt2 === "blutung"}
        onClose={() => setBlatt2(null)}
        value={bleeding}
        onChange={(v) => { setBleeding(v); changed(); }}
      />
      <EditSheet title="Eisprung-Zeichen" open={blatt2 === "eisprung"} onClose={() => setBlatt2(null)} instant>
        <ChipWahl label="Eisprung-Zeichen" mehrfach optionen={OVULATION_SIGNS.map((o) => ({ key: o.key, label: o.label }))} gewaehlt={ovSigns} onChange={(k) => { setOvSigns(k); changed(); }} />
      </EditSheet>
      <StaerkeBlatt titel="Symptome" open={blatt2 === "symptome"} onClose={() => setBlatt2(null)} jetzt={jetzt} jetztLabel={`Passt zu jetzt${ct?.phase ? " · " + PHASES[ct.phase].label : ""}`} haeufig={symSplit.top} weitere={symSplit.rest} werte={symptoms} onChange={setLevel} />
      <StaerkeBlatt titel="Anzeichen" open={blatt2 === "anzeichen"} onClose={() => setBlatt2(null)} haeufig={signSplit.top} weitere={signSplit.rest} werte={symptoms} onChange={setLevel} />
      <EditSheet title="Sauna" open={blatt2 === "sauna"} onClose={() => setBlatt2(null)} instant>
        <p className="blatt-label">Gänge</p>
        <ChipWahl label="Sauna Gänge" optionen={SAUNA_GAENGE.map((g) => ({ key: g, label: g }))} gewaehlt={details.sauna?.gaenge ? [details.sauna.gaenge] : []} onChange={(k) => setSauna({ gaenge: k[0] })} />
        <p className="blatt-label">Wann</p>
        <ChipWahl label="Sauna Zeitpunkt" optionen={SAUNA_WANN.map((w) => ({ key: w, label: WANN_LABEL[w] }))} gewaehlt={details.sauna?.wann ? [details.sauna.wann] : []} onChange={(k) => setSauna({ wann: k[0] })} />
        <ChipWahl label="Kältebecken" mehrfach optionen={[{ key: "kb", label: "Danach Kältebecken" }]} gewaehlt={details.sauna?.kaeltebecken ? ["kb"] : []} onChange={(k) => setSauna({ kaeltebecken: k.includes("kb") })} />
      </EditSheet>

      <EditSheet title="Tag wählen" open={monat} onClose={() => setMonat(false)} instant>
        <Monatskalender
          today={today}
          diary={history}
          ebenen={["zyklus", "symptome"]}
          merken="tagebuch-blatt"
          selected={day}
          maxForward={0}
          onPick={(d) => {
            if (d > today) return;
            setMonat(false);
            go(d);
          }}
        />
      </EditSheet>
      <EditSheet title="Journal" open={menue} onClose={() => setMenue(false)} instant>
        <div className="jr-menue">
          <Link href="/einstellungen/gewohnheiten" className="settings-link">Gewohnheiten verwalten <Icon name="weiter" size={14} /></Link>
          {feat.zyklus && <Link href="/zyklus#perioden" className="settings-link">Frühere Periode nachtragen <Icon name="weiter" size={14} /></Link>}
          <Link href="/gesundheit?t=krankverl" className="settings-link">Krank und verletzt <Icon name="weiter" size={14} /></Link>
          <Link href="/?kalender=1&von=tagebuch" className="settings-link">Verlauf im Kalender <Icon name="weiter" size={14} /></Link>
        </div>
      </EditSheet>
    </>
  );
}
