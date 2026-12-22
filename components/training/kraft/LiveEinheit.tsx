"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { planePausenPush, stornierePausenPush } from "@/lib/push";
import { loadInsightData } from "@/lib/insightData";
import { cycleToday } from "@/lib/cycle";
import { stats } from "@/lib/garmin";
import { daysAgo } from "@/lib/dates";
import {
  ANSTRENGUNG, REKORD_TEXT, SATZ_TYPEN, KB_STUFEN, fmtKg, gewichtText, gruppeVon, gruppenLabels, istKettlebell, rekordArt, schritteFuer, vorschlag, volumen,
  type RekordSatz, type SatzTyp, type Vorschlag, type Workout,
  gruppeBereinigen,
} from "@/lib/kraft";
import { karateWert, type Eintrag } from "@/lib/baukasten";
import Schrittwahl from "@/components/ui/Schrittwahl";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl from "@/components/ui/ChipWahl";
import Icon from "@/components/ui/Icon";
import Anordnen from "@/components/training/kraft/Anordnen";
import Tastenblock, { type Feld } from "@/components/training/kraft/Tastenblock";
import { anzeigeName, useBibliothek, type Uebung as BibUebung } from "@/lib/uebungen";
import UebungsAuswahl from "@/components/training/kraft/UebungsAuswahl";
import MuskelKarte from "@/components/training/kraft/MuskelKarte";
import { geraetVon, muskelName, stufe, stundenText, wirksameSaetze, zeilenAus, erholung as muskelErholung } from "@/lib/muskeln";
import { UebungsBlatt, UebungsMini, useUebungsBlatt } from "@/components/training/kraft/UebungsBild";

type Satz = { typ?: SatzTyp; id?: string; kg: number; reps: number; rpe: number | null; done: boolean };
type Uebung = { vor?: { kg: number; reps: number }[]; name: string; gruppe: number | null; kb: boolean; pair: boolean; zielReps: number; sets: Satz[]; letzte: string | null; vorschlag: Vorschlag | null };

const lsGet = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ohne Speicher weiter */ } };

// Ton: der Tipp auf „Satz abhaken“ schaltet Audio frei. Pausenende = Endzeit, kein Zählen im Hintergrund.
function useTon() {
  const ctx = useRef<AudioContext | null>(null);
  const freischalten = useCallback(() => {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx.current ??= new AC();
      if (ctx.current.state === "suspended") void ctx.current.resume();
    } catch { /* kein Ton */ }
  }, []);
  const piep = useCallback((laut: boolean) => {
    const c = ctx.current;
    if (!c) return;
    [0, 0.25, 0.5].forEach((t) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = 880;
      g.gain.value = laut ? 0.6 : 0.15;
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + t);
      o.stop(c.currentTime + t + 0.15);
    });
  }, []);
  return { freischalten, piep };
}

// Anzeige-Nummer zählt nur Sätze ohne Aufwärmen; Index in den Werten vom letzten Mal ebenso
const arbeitsIdx = (sets: Satz[], i: number) => sets.slice(0, i).filter((x) => x.typ !== "warm").length;
const zaehl = (sets: Satz[], i: number) => String(arbeitsIdx(sets, i) + 1);

export default function LiveEinheit({ workout, onEnde }: { workout: Workout; onEnde: (abgebrochen?: boolean) => void }) {
  const sb = supabase();
  const [uebungen, setUebungen] = useState<Uebung[]>([]);
  const [idx, setIdx] = useState(0);
  const [edit, setEdit] = useState<{ s: number; feld: Feld } | null>(null);
  const [fehler, setFehler] = useState("");
  const [warum, setWarum] = useState(false);
  const [neu, setNeu] = useState(false);
  const [abschluss, setAbschluss] = useState(false);
  const [anstrengung, setAnstrengung] = useState<number | null>(null);
  const [notiz, setNotiz] = useState("");
  const [jetzt, setJetzt] = useState(Date.now());
  const [pauseBis, setPauseBis] = useState<number | null>(null);
  const [pauseS, setPauseS] = useState(Number(lsGet("kraft-pause", "90")));
  const [ton, setTon] = useState(lsGet("kraft-ton", "leise"));
  const [proSatz, setProSatz] = useState(lsGet("kraft-rpe-satz", "aus") === "an");
  const [optionen, setOptionen] = useState(false);
  const [anordnen, setAnordnen] = useState(false);
  const bild = useUebungsBlatt();
  const { liste: bib, aendern: bibAendern } = useBibliothek();
  const [notizOffen, setNotizOffen] = useState(false);
  const [notizText, setNotizText] = useState("");
  const [typBlatt, setTypBlatt] = useState<number | null>(null);
  const [rueck, setRueck] = useState<{ text: string; undo: () => void } | null>(null);
  const gemeldet = useRef(false);
  const { freischalten, piep } = useTon();
  const [hist, setHist] = useState<Record<string, RekordSatz[]>>({});
  const [schrittWahl, setSchrittWahl] = useState<Record<string, number>>({});
  const [karate, setKarate] = useState<Pick<Eintrag, "name" | "art" | "modus" | "sets" | "reps" | "ref" | "kg">[]>([]);
  const [karateOffen, setKarateOffen] = useState<number | null>(null);
  const [karateOk, setKarateOk] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem(`kraft-karate-${workout.id}`) ?? "[]"); } catch { return []; } });
  const halten = useRef<{ t: ReturnType<typeof setTimeout> | null; x: number; y: number; lang: boolean }>({ t: null, x: 0, y: 0, lang: false });
  const [erholung, setErholung] = useState<string | null>(null);
  const [phase, setPhase] = useState<import("@/lib/cycle").Phase | null>(null);

  // Erholung heute und Zyklusphase für den Vorschlag (nur Hinweis)
  useEffect(() => {
    (async () => {
      try {
        const client = supabase();
        if (client) {
          const { data } = await client.from("garmin_daily").select("day, hrv_last_night, bb_max").gte("day", isoDay(daysAgo(29))).order("day");
          const rows = (data ?? []) as { day: string; hrv_last_night: number | null; bb_max: number | null }[];
          const latest = rows[rows.length - 1];
          const hrv = stats(rows.slice(0, -1).map((r) => r.hrv_last_night).filter((v): v is number => v !== null));
          if (latest && latest.day >= isoDay(daysAgo(1))) {
            if (latest.bb_max !== null && latest.bb_max < 40) setErholung(`Body Battery nur ${latest.bb_max}`);
            else if (latest.hrv_last_night !== null && hrv && hrv.sd > 0 && latest.hrv_last_night < hrv.mean - hrv.sd) setErholung(`HRV ${latest.hrv_last_night} ms, unter deinem Normalbereich`);
          }
        }
        const d = await loadInsightData();
        if (d) setPhase(cycleToday(isoDay(), d.diary).phase);
      } catch { /* ohne Hinweis weiter */ }
    })();
  }, []);

  // Wach bleiben, solange die Einheit läuft (iOS ab 18.4 in der Home-Bildschirm-App)
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const an = async () => {
      try {
        const nav = navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
        lock = (await nav.wakeLock?.request("screen")) ?? null;
      } catch { /* nicht verfügbar */ }
    };
    an();
    const sichtbar = () => { if (document.visibilityState === "visible") an(); };
    document.addEventListener("visibilitychange", sichtbar);
    return () => { document.removeEventListener("visibilitychange", sichtbar); lock?.release().catch(() => {}); };
  }, []);

  // Uhr der Einheit und der Pause
  useEffect(() => {
    const t = setInterval(() => setJetzt(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (pauseBis && jetzt >= pauseBis && !gemeldet.current) {
      gemeldet.current = true;
      if (ton !== "aus") piep(ton === "laut");
    }
  }, [jetzt, pauseBis, ton, piep]);

  // Übung laden: letzte Werte vorbelegen, Vorschlag berechnen
  const uebungLaden = useCallback(async (name: string, kb: boolean, pairStart: boolean, sets: number, reps: number, kg: number): Promise<Uebung> => {
    let vorSets: Satz[] | null = null;
    let letzte: string | null = null;
    let v: Vorschlag | null = null;
    let pair = pairStart;
    if (sb) {
      const { data } = await sb.from("workout_sets").select("*").eq("exercise", name).not("done_at", "is", null).neq("workout_id", workout.id).order("done_at", { ascending: false }).limit(40);
      const rows = ((data ?? []) as { workout_id: string; set_no: number; weight_kg: number; reps: number; rpe: number | null; pair: boolean; set_type?: string | null }[]).filter((r) => r.set_type !== "warm");
      if (rows.length) {
        const erste = rows[0].workout_id;
        const letzteRows = rows.filter((r) => r.workout_id === erste).sort((a, b) => a.set_no - b.set_no);
        pair = letzteRows[0].pair;
        vorSets = letzteRows.map((r) => ({ kg: Number(r.weight_kg), reps: r.reps, rpe: r.rpe, done: false }));
        letzte = `Letztes Mal ${gewichtText(Number(letzteRows[0].weight_kg), pair)} × ${letzteRows[0].reps}`;
        const ids = Array.from(new Set(rows.map((r) => r.workout_id))).slice(0, 3);
        const { data: ws } = await sb.from("workouts").select("id, effort").in("id", ids);
        const effort = new Map(((ws ?? []) as { id: string; effort: number | null }[]).map((w) => [w.id, w.effort]));
        v = vorschlag({ exercise: name, kb, pair, zielReps: letzteRows[0].reps, verlauf: rows.map((r) => ({ workout_id: r.workout_id, weight_kg: Number(r.weight_kg), reps: r.reps, rpe: r.rpe })), effort, schwachErholung: erholung, phase });
      }
    }
    const start = vorSets ?? Array.from({ length: sets }, () => ({ kg, reps, rpe: null, done: false }));
    // Bei Vorschlag mit höherem Gewicht die offenen Sätze damit vorbelegen
    const belegt = v && vorSets ? start.map((s) => ({ ...s, kg: v!.kg })) : start;
    return { vor: vorSets?.map((x) => ({ kg: x.kg, reps: x.reps })), name, gruppe: null, kb, pair, zielReps: belegt[0]?.reps ?? reps, sets: belegt, letzte, vorschlag: v };
  }, [sb, workout.id, erholung, phase]);

  // Gespeicherte Einheit wieder aufnehmen oder mit Startübungen beginnen
  useEffect(() => {
    if (!sb) return;
    (async () => {
      const { data } = await sb.from("workout_sets").select("*").eq("workout_id", workout.id).order("pos").order("set_no");
      const rows = (data ?? []) as { id: string; exercise: string; pos: number; set_no: number; weight_kg: number; reps: number; pair: boolean; rpe: number | null; done_at: string | null; grp?: number | null; set_type?: SatzTyp | null }[];
      if (rows.length) {
        const map = new Map<string, Uebung>();
        for (const r of rows) {
          const kb = istKettlebell(r.exercise);
          const u = map.get(r.exercise) ?? { name: r.exercise, gruppe: r.grp ?? null, kb, pair: r.pair, zielReps: r.reps, sets: [], letzte: null, vorschlag: null };
          u.sets.push({ id: r.id, kg: Number(r.weight_kg), reps: r.reps, rpe: r.rpe, done: !!r.done_at, typ: r.set_type ?? "normal" });
          map.set(r.exercise, u);
        }
        setUebungen(Array.from(map.values()));
      } else if (workout.template_id) {
        // Neue Einheit aus einer Vorlage: Übungen mit Zielwerten, letzte Werte und Vorschlag kommen aus dem Verlauf
        const { data: t } = await sb.from("workout_templates").select("items").eq("id", workout.template_id).maybeSingle();
        const items = ((t as { items?: { exercise: string; sets: number; reps: number; kg: number; pair: boolean; group?: number | null; kind?: string }[] } | null)?.items ?? []).filter((it) => it.kind !== "karate").slice(0, 30);
        const geladen: Uebung[] = [];
        for (const it of items) geladen.push({ ...(await uebungLaden(it.exercise, istKettlebell(it.exercise), !!it.pair, it.sets, it.reps, it.kg)), gruppe: it.group ?? null });
        if (geladen.length) setUebungen(geladen);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sb, workout.id]);

  const aktiv = uebungen[idx];
  // Notiz je Übung: steht in der Übungsbibliothek, erscheint beim nächsten Mal oben
  const bibU = aktiv ? bib.find((u) => u.name.toLowerCase() === aktiv.name.toLowerCase()) : undefined;
  useEffect(() => { setNotizText(bibU?.notiz ?? ""); setNotizOffen(false); }, [aktiv?.name, bibU?.notiz]);
  const notizSpeichern = () => { if (bibU && notizText.trim() !== bibU.notiz.trim()) void bibAendern(bibU, { notiz: notizText.trim() }); setNotizOffen(false); };

  // Frühere Sätze der aktiven Übung für Rekorde (alle Einheiten außer dieser)
  useEffect(() => {
    const name = aktiv?.name;
    if (!sb || !name || hist[name]) return;
    (async () => {
      const { data } = await sb.from("workout_sets").select("weight_kg, reps, pair, set_type").eq("exercise", name).not("done_at", "is", null).neq("workout_id", workout.id).limit(1000);
      const rows = ((data ?? []) as { weight_kg: number; reps: number; pair: boolean; set_type?: string | null }[]).filter((r) => r.set_type !== "warm");
      setHist((h) => ({ ...h, [name]: rows.map((r) => ({ kg: Number(r.weight_kg) * (r.pair ? 2 : 1), reps: r.reps })) }));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sb, aktiv?.name, workout.id]);

  // Karate-Einträge der Vorlage: stehen in der Einheit als eigener Block zum Abhaken
  useEffect(() => {
    if (!sb || !workout.template_id) return;
    (async () => {
      const { data: t } = await sb.from("workout_templates").select("items").eq("id", workout.template_id!).maybeSingle();
      const items = ((t as { items?: { exercise: string; kind?: string; art?: Eintrag["art"]; modus?: Eintrag["modus"]; sets?: number; reps?: number; kg?: number; ref?: string }[] } | null)?.items ?? []).filter((it) => it.kind === "karate");
      let eigen: Record<string, { sets?: number; reps?: number; kg?: number }> = {};
      try { eigen = JSON.parse(localStorage.getItem(`kraft-karate-werte-${workout.id}`) ?? "{}"); } catch { /* leer */ }
      setKarate(items.map((it, i) => ({ name: it.exercise, art: it.art, modus: it.modus, sets: it.sets ?? 1, reps: it.reps ?? 10, kg: it.kg ?? 0, ref: it.ref, ...eigen[i] })));
    })();
  }, [sb, workout.template_id, workout.id]);

  // Sätze, Wiederholungen und Widerstand eines Karate-Eintrags für heute anpassen (die Vorlage bleibt unverändert)
  const karateAendern = (i: number, p: Partial<Pick<Eintrag, "sets" | "reps" | "kg">>) => {
    const neu = karate.map((k, j) => (j === i ? { ...k, ...p } : k));
    setKarate(neu);
    const eigen: Record<number, unknown> = {};
    neu.forEach((k, j) => { eigen[j] = { sets: k.sets, reps: k.reps, kg: k.kg }; });
    lsSet(`kraft-karate-werte-${workout.id}`, JSON.stringify(eigen));
  };

  // Abhaken zählt bei Techniken aus der Grundschule die Wiederholungen des Tages mit (nur Üben, nicht Belastung)
  const karateAbhaken = async (i: number) => {
    const k = karate[i];
    const an = !karateOk.includes(i);
    const neu = an ? [...karateOk, i] : karateOk.filter((x) => x !== i);
    setKarateOk(neu);
    lsSet(`kraft-karate-${workout.id}`, JSON.stringify(neu));
    if (!sb || !k?.ref || k.art !== "technik" || k.modus !== "wdh") return;
    const tag = isoDay();
    const delta = (an ? 1 : -1) * k.reps * Math.max(1, k.sets);
    const { data } = await sb.from("karate_uebung").select("reps").eq("item_key", k.ref).eq("day", tag).maybeSingle();
    const reps = Math.max(0, ((data as { reps: number } | null)?.reps ?? 0) + delta);
    await sb.from("karate_uebung").upsert({ item_key: k.ref, day: tag, reps }, { onConflict: "user_id,item_key,day" });
  };

  // Kombi-Übung (Technik + Gerät): die Wiederholungen zählen auch als „Karate geübt“ in der Grundschule
  const kombiZaehlen = async (name: string, delta: number) => {
    const b = bib.find((x) => x.technik && (x.name === name || anzeigeName(x, bib) === name));
    if (!sb || !b?.technik || !delta) return;
    const tag = isoDay();
    const { data } = await sb.from("karate_uebung").select("reps").eq("item_key", b.technik).eq("day", tag).maybeSingle();
    const reps = Math.max(0, ((data as { reps: number } | null)?.reps ?? 0) + delta);
    await sb.from("karate_uebung").upsert({ item_key: b.technik, day: tag, reps }, { onConflict: "user_id,item_key,day" });
  };

  const hinzufuegen = async (u: { name: string; kb?: boolean; pair?: boolean; sets?: number; reps?: number; kg?: number }) => {
    const def = { kb: true, pair: false, sets: 3, reps: 10, kg: 8, ...u };
    const e = await uebungLaden(def.name, def.kb, def.pair, def.sets, def.reps, def.kg);
    setUebungen((x) => [...x, e]);
    setIdx(uebungen.length);
    setNeu(false);
  };

  const speichereSatz = async (ex: Uebung, exIdx: number, sIdx: number, s: Satz) => {
    if (!sb) return s;
    const basis = { workout_id: workout.id, exercise: ex.name, pos: exIdx, set_no: sIdx + 1, weight_kg: s.kg, reps: s.reps, pair: ex.pair, rpe: s.rpe, done_at: new Date().toISOString(), ...(ex.gruppe !== null ? { grp: ex.gruppe } : {}) };
    const typ = s.typ ?? "normal";
    // Ohne Migration 20261212090000 gibt es die Spalte set_type nicht: dann ohne Satztyp speichern
    const speichern = async (row: Record<string, unknown>) => (s.id ? sb.from("workout_sets").update(row).eq("id", s.id).select("id").single() : sb.from("workout_sets").insert(row).select("id").single());
    let res = await speichern(typ === "normal" ? basis : { ...basis, set_type: typ });
    if (res.error && typ !== "normal" && res.error.message.includes("set_type")) res = await speichern(basis);
    if (res.error) setFehler("Satz konnte nicht gespeichert werden: " + res.error.message);
    return s.id ? s : { ...s, id: (res.data as { id: string } | null)?.id };
  };

  const setzeSatz = (sIdx: number, patch: Partial<Satz>) =>
    setUebungen((all) => all.map((u, i) => (i !== idx ? u : { ...u, sets: u.sets.map((s, j) => (j === sIdx ? { ...s, ...patch } : s)) })));

  // Wert geändert: bei schon abgehaktem Satz sofort mitspeichern
  const wertAendern = (sIdx: number, feld: Feld, v: number) => {
    const patch: Partial<Satz> = feld === "kg" ? { kg: v } : feld === "reps" ? { reps: Math.round(v) } : { rpe: v >= 1 && v <= 10 ? Math.round(v) : null };
    setzeSatz(sIdx, patch);
  };
  useEffect(() => {
    // abgehakte Sätze nach Änderung nachspeichern (leicht verzögert)
    if (!aktiv) return;
    const t = setTimeout(() => {
      aktiv.sets.forEach((s, i) => { if (s.done && s.id) void speichereSatz(aktiv, idx, i, s); });
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktiv?.sets.map((s) => `${s.kg}-${s.reps}-${s.rpe}`).join("|"), aktiv?.pair]);

  const abhaken = async (sIdx: number) => {
    freischalten();
    if (!aktiv) return;
    const s = aktiv.sets[sIdx];
    if (s.done) {
      stornierePausenPush();
      if (s.id && sb) await sb.from("workout_sets").delete().eq("id", s.id);
      setzeSatz(sIdx, { done: false, id: undefined });
      void kombiZaehlen(aktiv.name, -s.reps);
      return;
    }
    const gespeichert = await speichereSatz(aktiv, idx, sIdx, s);
    void kombiZaehlen(aktiv.name, s.reps);
    setzeSatz(sIdx, { done: true, id: gespeichert.id });
    const ex = aktiv, exIdx = idx, satzId = gespeichert.id;
    setRueck({
      text: `Satz ${zaehl(ex.sets, sIdx)} abgehakt`,
      undo: async () => {
        stornierePausenPush();
        setPauseBis(null);
        if (satzId && sb) await sb.from("workout_sets").delete().eq("id", satzId);
        void kombiZaehlen(ex.name, -s.reps);
        setUebungen((all) => all.map((u, i) => (i !== exIdx ? u : { ...u, sets: u.sets.map((x, j) => (j === sIdx ? { ...x, done: false, id: undefined } : x)) })));
        setRueck(null);
      },
    });
    // Supersatz: erst die nächste Übung der Runde, die Pause beginnt nach der letzten
    const mitglieder = gruppeVon(uebungen, idx);
    const pos = mitglieder.indexOf(idx);
    const offen = (j: number) => uebungen[j].sets.some((x) => !x.done);
    if (mitglieder.length > 1 && pos < mitglieder.length - 1 && offen(mitglieder[pos + 1])) {
      stornierePausenPush();
      setPauseBis(null);
      setIdx(mitglieder[pos + 1]);
      return;
    }
    // Aufwärm- und Drop-Sätze: keine Pause, direkt der nächste Satz
    if (s.typ === "warm" || s.typ === "drop") return;
    gemeldet.current = false;
    const ende = Date.now() + pauseS * 1000;
    setPauseBis(ende);
    planePausenPush(ende);
    if (mitglieder.length > 1 && pos === mitglieder.length - 1 && offen(mitglieder[0])) setIdx(mitglieder[0]);
  };

  const pauseAnpassen = (ds: number) => {
    if (!pauseBis) return;
    const ende = Math.max(Date.now() + 1000, pauseBis + ds * 1000);
    gemeldet.current = false;
    setPauseBis(ende);
    stornierePausenPush();
    planePausenPush(ende);
  };

  // Wischen nach links oder rechts auf der Übung öffnet die Einheit als Liste
  const wisch = useRef<{ x: number; y: number } | null>(null);
  const wischStart = (ev: React.TouchEvent) => { wisch.current = { x: ev.touches[0].clientX, y: ev.touches[0].clientY }; };
  const wischEnde = (ev: React.TouchEvent) => {
    const a = wisch.current; wisch.current = null;
    if (!a) return;
    const dx = ev.changedTouches[0].clientX - a.x, dy = ev.changedTouches[0].clientY - a.y;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 40) { haltenEnde(); setEdit(null); setAnordnen(true); }
  };

  const satzDazu = () => {
    if (!aktiv) return;
    const l = aktiv.sets[aktiv.sets.length - 1];
    setUebungen((all) => all.map((u, i) => (i !== idx ? u : { ...u, sets: [...u.sets, { kg: l?.kg ?? 0, reps: l?.reps ?? 10, rpe: null, done: false }] })));
  };

  const typSetzen = (sIdx: number, typ: SatzTyp) => {
    if (!aktiv) return;
    const neu = { ...aktiv.sets[sIdx], typ };
    setzeSatz(sIdx, { typ });
    if (neu.done) void speichereSatz(aktiv, idx, sIdx, neu);
    setTypBlatt(null);
  };

  // Aufwärmsätze auf Knopfdruck: 50 % × 8 und 75 % × 5 des ersten Arbeitsgewichts, auf Stufen gerundet (nur Vorschlag, änderbar)
  const aufwaermen = () => {
    if (!aktiv) return;
    const ziel = aktiv.sets[0]?.kg ?? 0;
    if (ziel <= 0) return;
    const runde = (x: number) => (aktiv.kb ? KB_STUFEN.reduce((b, s) => (Math.abs(s - x) < Math.abs(b - x) ? s : b), KB_STUFEN[0]) : Math.round(x / 2.5) * 2.5);
    const warm: Satz[] = [[0.5, 8], [0.75, 5]].map(([f, r]) => ({ kg: runde(ziel * f), reps: r, rpe: null, done: false, typ: "warm" as SatzTyp }));
    setUebungen((all) => all.map((u, i) => (i !== idx ? u : { ...u, sets: [...warm, ...u.sets] })));
  };

  // Satz entfernen (5 Sekunden Rückgängig, ein abgehakter Satz wird dabei wieder gespeichert), danach Nummern nachziehen
  const nummernNachziehen = async (exIdx: number, sets: Satz[]) => {
    if (!sb) return;
    for (let k = 0; k < sets.length; k++) if (sets[k].id) await sb.from("workout_sets").update({ set_no: k + 1 }).eq("id", sets[k].id!);
    void exIdx;
  };
  const satzLoeschen = async (sIdx: number) => {
    if (!aktiv || aktiv.sets.length < 2) return;
    const ex = aktiv, exIdx = idx, weg = ex.sets[sIdx];
    if (weg.done) { stornierePausenPush(); if (weg.id && sb) await sb.from("workout_sets").delete().eq("id", weg.id); }
    const rest = ex.sets.filter((_, j) => j !== sIdx);
    setUebungen((all) => all.map((u, i) => (i !== exIdx ? u : { ...u, sets: rest })));
    void nummernNachziehen(exIdx, rest);
    setEdit(null);
    setRueck({
      text: `Satz ${sIdx + 1} entfernt`,
      undo: async () => {
        const neu = weg.done ? await speichereSatz(ex, exIdx, sIdx, weg) : weg;
        const mit = [...rest.slice(0, sIdx), { ...weg, id: neu.id }, ...rest.slice(sIdx)];
        setUebungen((all) => all.map((u, i) => (i !== exIdx ? u : { ...u, sets: mit })));
        void nummernNachziehen(exIdx, mit);
        setRueck(null);
      },
    });
  };
  const satzWeg = () => aktiv && satzLoeschen(aktiv.sets.length - 1);
  // Kopie direkt unter dem Satz, noch nicht abgehakt
  const satzDuplizieren = (sIdx: number) => {
    if (!aktiv) return;
    const q = aktiv.sets[sIdx];
    const kopie: Satz = { kg: q.kg, reps: q.reps, rpe: null, done: false, typ: q.typ };
    const mit = [...aktiv.sets.slice(0, sIdx + 1), kopie, ...aktiv.sets.slice(sIdx + 1)];
    setUebungen((all) => all.map((u, i) => (i !== idx ? u : { ...u, sets: mit })));
    void nummernNachziehen(idx, mit);
    setTypBlatt(null);
  };
  useEffect(() => {
    if (!rueck) return;
    const t = setTimeout(() => setRueck(null), 5000);
    return () => clearTimeout(t);
  }, [rueck]);

  const paarUmschalten = () => {
    setUebungen((all) => all.map((u, i) => (i !== idx ? u : { ...u, pair: !u.pair })));
  };

  // Reihenfolge und Supersätze ändern, gespeicherte Sätze mitziehen
  const ordnungAnwenden = async (neu: Uebung[]) => {
    const aktivName = aktiv?.name;
    setUebungen(neu);
    const i = neu.findIndex((u) => u.name === aktivName);
    if (i >= 0) setIdx(i);
    if (!sb) return;
    for (let k = 0; k < neu.length; k++) {
      const u = neu[k];
      if (!u.sets.some((x) => x.id)) continue;
      const { error } = await sb.from("workout_sets").update({ pos: k, grp: u.gruppe }).eq("workout_id", workout.id).eq("exercise", u.name);
      if (error) await sb.from("workout_sets").update({ pos: k }).eq("workout_id", workout.id).eq("exercise", u.name);
    }
  };

  // Übung aus der Einheit nehmen: gespeicherte Sätze löschen, Supersätze und Positionen nachziehen
  const uebungEntfernen = async (i: number) => {
    const weg = uebungen[i];
    if (!weg || uebungen.length < 2) return;
    if (weg.sets.some((x) => x.done)) stornierePausenPush();
    const doneReps = weg.sets.filter((x) => x.done).reduce((a, x) => a + x.reps, 0);
    if (doneReps) void kombiZaehlen(weg.name, -doneReps);
    if (sb) await sb.from("workout_sets").delete().eq("workout_id", workout.id).eq("exercise", weg.name);
    const neu = gruppeBereinigen(uebungen.filter((_, j) => j !== i));
    const aktivName = aktiv?.name === weg.name ? undefined : aktiv?.name;
    setUebungen(neu);
    setIdx(Math.max(0, aktivName ? neu.findIndex((u) => u.name === aktivName) : Math.min(i, neu.length - 1)));
    if (!sb) return;
    for (let k = 0; k < neu.length; k++) {
      if (!neu[k].sets.some((x) => x.id)) continue;
      const { error } = await sb.from("workout_sets").update({ pos: k, grp: neu[k].gruppe }).eq("workout_id", workout.id).eq("exercise", neu[k].name);
      if (error) await sb.from("workout_sets").update({ pos: k }).eq("workout_id", workout.id).eq("exercise", neu[k].name);
    }
  };

  // Übung tauschen: Platz, Supersatz und Anzahl Sätze bleiben, Gewicht und Wiederholungen kommen von der neuen Übung (abgehakte Sätze bleiben, wie sie sind)
  const uebungTauschen = async (i: number, wahl: BibUebung | string) => {
    const alt = uebungen[i];
    if (!alt) return;
    const u = typeof wahl === "string" ? { name: wahl, kb: false, pair: false, sets: 3, reps: 10, kg: 0 } : waehle(wahl);
    if (uebungen.some((x, j) => j !== i && x.name === u.name)) return;
    const frisch = await uebungLaden(u.name, u.kb, u.pair, alt.sets.length, u.reps, u.kg);
    const hatErledigt = alt.sets.some((x) => x.done);
    const neu: Uebung = hatErledigt
      ? { ...alt, name: u.name, kb: u.kb, letzte: frisch.letzte, vorschlag: frisch.vorschlag }
      : { ...frisch, gruppe: alt.gruppe, sets: frisch.sets.length === alt.sets.length ? frisch.sets : Array.from({ length: alt.sets.length }, (_, k) => frisch.sets[k] ?? frisch.sets[frisch.sets.length - 1]) };
    if (hatErledigt && sb) await sb.from("workout_sets").update({ exercise: u.name }).eq("workout_id", workout.id).eq("exercise", alt.name);
    setUebungen((all) => all.map((x, j) => (j === i ? neu : x)));
  };

  const beenden = async () => {
    if (!sb) return;
    stornierePausenPush();
    // Abgehakte Karate-Einträge der Vorlage mitspeichern, damit sie nachträglich korrigierbar sind
    const erledigtK = karate.map((k, i) => ({ k, i })).filter(({ k, i }) => karateOk.includes(i) && k.ref && k.art === "technik" && k.modus === "wdh").map(({ k }) => ({ ref: k.ref as string, name: k.name, reps: k.reps * Math.max(1, k.sets) }));
    const basis = { ended_at: new Date().toISOString(), effort: anstrengung, note: notiz.trim() || null };
    let { error } = await sb.from("workouts").update(erledigtK.length ? { ...basis, karate: erledigtK } : basis).eq("id", workout.id);
    if (error && erledigtK.length && error.message.includes("karate")) ({ error } = await sb.from("workouts").update(basis).eq("id", workout.id));
    if (error) return setFehler("Einheit konnte nicht gespeichert werden: " + error.message);
    onEnde();
  };

  const verwerfen = async () => {
    if (!sb) return;
    stornierePausenPush();
    await sb.from("workouts").delete().eq("id", workout.id);
    onEnde(true);
  };

  const erledigt = useMemo(() => uebungen.flatMap((u) => u.sets.filter((s) => s.done && s.typ !== "warm").map((s) => ({ weight_kg: s.kg, reps: s.reps, pair: u.pair }))), [uebungen]);
  const muskelStufen = useMemo(() => {
    const eff = wirksameSaetze(uebungen.flatMap((u) => u.sets.filter((x) => x.done && x.typ !== "warm").map((x) => ({ exercise: u.name, reps: x.reps, rpe: x.rpe }))), bib);
    const out: Record<string, number> = {};
    for (const k in eff) out[k] = stufe(eff[k]);
    return { eff, out };
  }, [uebungen, bib]);
  const muskelRest = useMemo(() => muskelErholung([{ ende: new Date().toISOString(), saetze: uebungen.flatMap((u) => u.sets.filter((x) => x.done && x.typ !== "warm").map((x) => ({ exercise: u.name, reps: x.reps, rpe: x.rpe }))) }], bib, Date.now()), [uebungen, bib]);
  const dauerMin = Math.max(0, Math.round((jetzt - new Date(workout.started_at).getTime()) / 60000));
  const rest = pauseBis ? Math.max(0, Math.ceil((pauseBis - jetzt) / 1000)) : null;
  const restText = rest === null ? "" : `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, "0")}`;
  const labels = gruppenLabels(uebungen);
  const bearbeitet = edit && aktiv ? aktiv.sets[edit.s] : null;
  const geraet = aktiv ? geraetVon(aktiv.name, bib) ?? (aktiv.kb ? "kettlebell" : "sonstiges") : "sonstiges";
  const alternativen = schritteFuer(geraet);
  const schritt = schrittWahl[geraet] ?? Number(lsGet(`kraft-schritt-${geraet}`, String(alternativen[0])));
  const schrittGueltig = alternativen.includes(schritt) ? schritt : alternativen[0];
  // Rekord je Satz: gegen frühere Einheiten und die schon abgehakten Sätze dieser Übung
  const rekorde = useMemo(() => {
    if (!aktiv) return [] as (ReturnType<typeof rekordArt>)[];
    const vorher = hist[aktiv.name];
    if (!vorher) return aktiv.sets.map(() => null);
    const gesehen: RekordSatz[] = [...vorher];
    return aktiv.sets.map((s) => {
      if (!s.done || s.typ === "warm") return null;
      const x = { kg: s.kg * (aktiv.pair ? 2 : 1), reps: s.reps };
      const r = rekordArt(x, gesehen);
      gesehen.push(x);
      return r;
    });
  }, [aktiv, hist]);
  // Lang drücken auf eine Satzzeile öffnet die Aktionen (Typ, Duplizieren, Löschen)
  const haltenStart = (i: number) => (ev: React.PointerEvent) => {
    const h = halten.current;
    h.lang = false; h.x = ev.clientX; h.y = ev.clientY;
    if (h.t) clearTimeout(h.t);
    h.t = setTimeout(() => { h.lang = true; setTypBlatt(i); if (navigator.vibrate) navigator.vibrate(10); }, 480);
  };
  const haltenEnde = () => { const h = halten.current; if (h.t) clearTimeout(h.t); h.t = null; };
  const haltenBewegt = (ev: React.PointerEvent) => { const h = halten.current; if (h.t && Math.hypot(ev.clientX - h.x, ev.clientY - h.y) > 10) haltenEnde(); };
  const nachLang = (ev: React.MouseEvent) => { if (halten.current.lang) { ev.preventDefault(); ev.stopPropagation(); halten.current.lang = false; } };
  const unten = (rueck || rest !== null) ? (
    <>
      {rueck && (
        <div className="kraft-undo" role="status">
          <span>{rueck.text}</span>
          <button type="button" className="btn btn-link" onClick={rueck.undo}>Rückgängig</button>
        </div>
      )}
      {rest !== null && (
        <div className="kraft-pausenband" role="timer" aria-label="Pause">
          <button type="button" className="pill pill-sm" onClick={() => pauseAnpassen(-15)} aria-label="15 Sekunden weniger">−15</button>
          <div className="kraft-pausenband-mitte">
            <strong className="kraft-timer">{rest === 0 ? "Weiter" : restText}</strong>
            <div className="kraft-balken"><i style={{ width: `${rest === 0 ? 100 : Math.min(100, 100 - (rest / pauseS) * 100)}%` }} /></div>
          </div>
          <button type="button" className="pill pill-sm" onClick={() => pauseAnpassen(15)} aria-label="15 Sekunden mehr">+15</button>
          <button type="button" className="btn btn-link" onClick={() => { setPauseBis(null); stornierePausenPush(); }}>Aus</button>
        </div>
      )}
    </>
  ) : null;
  const danach = aktiv && uebungen[idx + 1] ? uebungen[idx + 1] : null;

  if (abschluss) {
    return (
      <>
        <section className="card">
          <div className="card-row">
            <h2>Geschafft</h2>
            <span className="meta">{dauerMin} min</span>
          </div>
          <div className="kraft-zahlen">
            <div><span className="eyebrow">Volumen</span><strong className="value-big">{Math.round(volumen(erledigt)).toLocaleString("de-DE")} kg</strong></div>
            <div><span className="eyebrow">Sätze</span><strong className="value-big">{erledigt.length}</strong></div>
          </div>
        </section>
        {Object.keys(muskelStufen.out).length > 0 && (
          <MuskelKarte
            kopf="Beanspruchte Muskeln"
            titel={`${muskelName(zeilenAus(muskelStufen.out, () => "")[0]?.key ?? "ganz")} war heute am stärksten dran`}
            stufen={muskelStufen.out}
            zeilen={zeilenAus(muskelStufen.out, (k) => `${Math.round(muskelStufen.eff[k])} Sätze · ${stundenText(muskelRest[k] ?? 0)}`)}
          />
        )}
        <section className="card">
          <h2>Wie anstrengend war das Training?</h2>
          <div className="kraft-skala" role="radiogroup" aria-label="Anstrengung von 1 bis 10">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={anstrengung === n} className="pill" onClick={() => setAnstrengung(n)}>{n}</button>
            ))}
          </div>
          <span className="meta">{anstrengung ? ANSTRENGUNG[anstrengung] : "1 = sehr leicht, 10 = nichts ging mehr"}</span>
        </section>
        <section className="card">
          <h2>Notiz</h2>
          <textarea className="input" rows={2} value={notiz} onChange={(e) => setNotiz(e.target.value)} aria-label="Notiz zur Einheit" />
        </section>
        {fehler && <p className="alert">{fehler}</p>}
        <div className="footer-links left">
          <button type="button" className="btn btn-dark" onClick={beenden}>Speichern</button>
          <button type="button" className="btn btn-link" onClick={() => setAbschluss(false)}>Zurück</button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="card-row kraft-kopf">
        <div>
          <span className="eyebrow">{workout.name ?? "Krafttraining"}</span>
          <strong className="kraft-timer">{dauerMin} min</strong>
        </div>
        <button type="button" className="btn btn-link" onClick={() => setOptionen(!optionen)}>Optionen</button>
      </div>

      {optionen && (
        <section className="card">
          <span className="eyebrow">Pause</span>
          <ChipWahl label="Pausenlänge" optionen={[60, 90, 120, 180].map((s) => ({ key: String(s), label: `${s / 60 >= 1 && s % 60 === 0 ? s / 60 + " min" : s + " s"}` }))} gewaehlt={[String(pauseS)]} onChange={(g) => { if (g[0]) { setPauseS(Number(g[0])); lsSet("kraft-pause", g[0]); } }} />
          <span className="eyebrow">Ton am Pausenende</span>
          <ChipWahl label="Ton" optionen={[{ key: "aus", label: "Aus" }, { key: "leise", label: "Leise" }, { key: "laut", label: "Laut" }]} gewaehlt={[ton]} onChange={(g) => { if (g[0]) { setTon(g[0]); lsSet("kraft-ton", g[0]); freischalten(); if (g[0] !== "aus") piep(g[0] === "laut"); } }} />
          <span className="eyebrow">Anstrengung je Satz</span>
          <ChipWahl label="Anstrengung je Satz" optionen={[{ key: "aus", label: "Nur am Ende" }, { key: "an", label: "Auch je Satz" }]} gewaehlt={[proSatz ? "an" : "aus"]} onChange={(g) => { if (g[0]) { setProSatz(g[0] === "an"); lsSet("kraft-rpe-satz", g[0]); } }} />
        </section>
      )}

      {uebungen.length > 1 && (
        <div className="kraft-leiste">
          <ChipWahl label="Übung" optionen={uebungen.map((u, i) => ({ key: String(i), label: labels[i] ? `${labels[i]} ${u.name}` : u.name }))} gewaehlt={[String(idx)]} onChange={(g) => { if (g[0]) { setIdx(Number(g[0])); setEdit(null); } }} />
          <button type="button" className="btn btn-link" onClick={() => setAnordnen(true)}>Anordnen</button>
        </div>
      )}

      {!aktiv && (
        <section className="card kraft-leer">
          <h2>Womit startest du?</h2>
          <button type="button" className="btn btn-dark" onClick={() => setNeu(true)}>Übung wählen</button>
        </section>
      )}

      {aktiv && (
        <section className="card kraft-wisch" onTouchStart={wischStart} onTouchEnd={wischEnde}>
          <div className="card-row">
            <div className="card-row">
              <UebungsMini b={{ name: aktiv.name, geraet: aktiv.kb ? "kettlebell" : undefined }} onClick={() => bild.oeffnen({ name: aktiv.name, geraet: aktiv.kb ? "kettlebell" : undefined })} />
              <h2><button type="button" className="kraft-titel" onClick={() => { setEdit(null); setAnordnen(true); }} aria-label={`${aktiv.name}: Einheit als Liste öffnen`}>{aktiv.name}</button></h2>
              {labels[idx] && <span className="kraft-gruppe-tag"><Icon name="kette" size={14} />Supersatz {labels[idx]}</span>}
            </div>
            {aktiv.kb && (
              <button type="button" className="pill pill-sm" aria-pressed={aktiv.pair} onClick={paarUmschalten}>Paar</button>
            )}
          </div>
          {aktiv.letzte && <span className="meta">{aktiv.letzte}</span>}
          {bibU && (notizOffen ? (
            <textarea className="input" rows={2} value={notizText} onChange={(e) => setNotizText(e.target.value)} onBlur={notizSpeichern} aria-label="Notiz zur Übung" autoFocus />
          ) : bibU.notiz ? (
            <button type="button" className="kraft-notiz" onClick={() => setNotizOffen(true)}>{bibU.notiz}</button>
          ) : null)}
          <div className={proSatz ? "kraft-satz kraft-satz-kopf kraft-mit-rpe" : "kraft-satz kraft-satz-kopf"}>
            <span>Satz</span><span>{aktiv.pair ? "kg je Bell" : "kg"}</span><span>Wdh.</span>{proSatz && <span>Anstr.</span>}<span />
          </div>
          {aktiv.sets.map((s, i) => (
            <Fragment key={i}>
            <div className={proSatz ? "kraft-satz kraft-mit-rpe" : "kraft-satz"} onPointerDown={haltenStart(i)} onPointerUp={haltenEnde} onPointerLeave={haltenEnde} onPointerCancel={haltenEnde} onPointerMove={haltenBewegt} onClickCapture={nachLang} onContextMenu={(ev) => ev.preventDefault()}>
              <button type="button" className="kraft-typ" data-typ={s.typ ?? "normal"} aria-label={`Satz ${i + 1}: Satztyp ändern`} onClick={() => setTypBlatt(i)}>{SATZ_TYPEN.find((t) => t.key === (s.typ ?? "normal"))?.kurz || zaehl(aktiv.sets, i)}</button>
              <button type="button" className={edit?.s === i && edit.feld === "kg" ? "kraft-feld an" : "kraft-feld"} onClick={() => setEdit({ s: i, feld: "kg" })} aria-label={`Gewicht Satz ${i + 1}`}>{s.kg > 0 ? fmtKg(s.kg) : "0"}</button>
              <button type="button" className={edit?.s === i && edit.feld === "reps" ? "kraft-feld an" : "kraft-feld"} onClick={() => setEdit({ s: i, feld: "reps" })} aria-label={`Wiederholungen Satz ${i + 1}`}>{s.reps}</button>
              {proSatz && <button type="button" className={edit?.s === i && edit.feld === "rpe" ? "kraft-feld an" : "kraft-feld"} onClick={() => setEdit({ s: i, feld: "rpe" })} aria-label={`Anstrengung Satz ${i + 1}`}>{s.rpe ?? "–"}</button>}
              <button type="button" className={s.done ? "kraft-haken an" : "kraft-haken"} aria-label={s.done ? `Satz ${i + 1} zurücknehmen` : `Satz ${i + 1} abhaken`} aria-pressed={s.done} onClick={() => abhaken(i)}>
                <Icon name="haken" size={18} />
              </button>
            </div>
            {rekorde[i] && <span className="kraft-rekord" role="status"><Icon name="stern" size={12} />{REKORD_TEXT[rekorde[i]!]}</span>}
            {s.typ !== "warm" && aktiv.vor?.[arbeitsIdx(aktiv.sets, i)] && !s.done && <span className="meta kraft-vor">letztes Mal {fmtKg(aktiv.vor[arbeitsIdx(aktiv.sets, i)].kg)} × {aktiv.vor[arbeitsIdx(aktiv.sets, i)].reps}</span>}
            </Fragment>
          ))}
          <div className="kraft-aktionen">
            <button type="button" className="btn btn-quiet" onClick={satzDazu}>+ Satz</button>
            {aktiv.sets.length > 1 && <button type="button" className="btn btn-quiet" onClick={satzWeg}>− Satz</button>}
            {bibU && !bibU.notiz && !notizOffen && <button type="button" className="btn btn-quiet" onClick={() => setNotizOffen(true)}>Notiz</button>}
            {!aktiv.sets.some((x) => x.done || x.typ === "warm") && (aktiv.sets[0]?.kg ?? 0) > 0 && <button type="button" className="btn btn-quiet" onClick={aufwaermen}>Aufwärmen</button>}
          </div>
        </section>
      )}

      {aktiv?.vorschlag && (
        <section className="card">
          <div className="card-row">
            <div>
              <span className="eyebrow">Vorschlag Coach</span>
              <div className="row-strong">{aktiv.vorschlag.text}</div>
            </div>
            <button type="button" className="pill pill-sm" aria-expanded={warum} onClick={() => setWarum(!warum)}>Warum?</button>
          </div>
          {warum && aktiv.vorschlag.gruende.map((g) => <p key={g} className="meta">{g}</p>)}
          {aktiv.vorschlag.kg !== aktiv.sets[0]?.kg && !aktiv.sets.some((s) => s.done) && (
            <button type="button" className="btn btn-soft" onClick={() => setUebungen((all) => all.map((u, i) => (i !== idx ? u : { ...u, sets: u.sets.map((s) => ({ ...s, kg: u.vorschlag!.kg })) })))}>Übernehmen</button>
          )}
        </section>
      )}

      {danach && (
        <button type="button" className="card kraft-danach" onClick={() => { setIdx(idx + 1); setEdit(null); }} aria-label={`Weiter mit ${danach.name}`}>
          <span><span className="eyebrow">Danach</span><b>{danach.name}</b></span>
          <span className="meta">{danach.sets.filter((x) => x.typ !== "warm").length} × {danach.zielReps}{(danach.sets[0]?.kg ?? 0) > 0 ? ` · ${gewichtText(danach.sets[0].kg, danach.pair)}` : ""}</span>
          <Icon name="weiter" size={18} />
        </button>
      )}

      {karate.length > 0 && (
        <section className="card kraft-karate" aria-label="Karate">
          <div className="card-row">
            <h2>Karate</h2>
            <span className="meta">{karateOk.length} von {karate.length}</span>
          </div>
          {karate.map((k, i) => (
            <div key={i}>
              <div className="kraft-karate-zeile" role="group">
                <button type="button" className="kraft-karate-haken" aria-pressed={karateOk.includes(i)} aria-label={`${k.name} abhaken`} onClick={() => karateAbhaken(i)}>
                  <span className={karateOk.includes(i) ? "kraft-haken an" : "kraft-haken"} aria-hidden="true"><Icon name="haken" size={18} /></span>
                </button>
                <button type="button" className="kraft-karate-name" aria-pressed={karateOk.includes(i)} onClick={() => karateAbhaken(i)}>
                  <b>{k.name}</b><small>{k.art === "kata" ? "Kata" : k.art === "partner" ? "Partnerübung" : "Technik"}</small>
                </button>
                <button type="button" className="kraft-karate-wert meta" aria-expanded={karateOffen === i} aria-label={`${k.name} anpassen`} onClick={() => setKarateOffen(karateOffen === i ? null : i)}>
                  {karateWert(k)}{k.kg > 0 ? ` · ${k.kg} kg` : ""}
                </button>
              </div>
              {karateOffen === i && (
                <div className="kraft-karate-anpassen">
                  {k.modus !== "durchgang" && <Schrittwahl label="Sätze" value={k.sets} step={1} min={1} max={12} einheit="" nachkomma={0} onChange={(v) => karateAendern(i, { sets: v })} />}
                  <Schrittwahl label={k.modus === "zeit" ? "Zeit" : k.modus === "durchgang" ? "Durchgänge" : "Wiederholungen"} value={k.reps} step={k.modus === "zeit" ? 30 : k.modus === "durchgang" ? 1 : 5} min={1} max={k.modus === "zeit" ? 3600 : 100} einheit={k.modus === "zeit" ? "s" : ""} nachkomma={0} onChange={(v) => karateAendern(i, { reps: v })} />
                  <Schrittwahl label="Widerstand" value={k.kg} step={0.5} min={0} max={50} einheit="kg" nachkomma={1} onChange={(v) => karateAendern(i, { kg: v })} />
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {aktiv && <button type="button" className="btn btn-quiet" onClick={() => setNeu(true)}>+ Übung</button>}
      <UebungsAuswahl open={neu} vorhanden={uebungen.map((x) => x.name)} onWahl={(u) => hinzufuegen(waehle(u))} onEigene={(n) => hinzufuegen({ name: n, kb: false, kg: 0 })} onClose={() => setNeu(false)} />

      {fehler && <p className="alert">{fehler}</p>}

      <div className="footer-links left kraft-unten">
        <button type="button" className="btn btn-dark" onClick={() => { setEdit(null); setAbschluss(true); }} disabled={!erledigt.length}>Beenden</button>
        <button type="button" className="btn btn-link" onClick={verwerfen}>Verwerfen</button>
      </div>

      <Anordnen open={anordnen} titel="Übungen anordnen" liste={uebungen} onChange={ordnungAnwenden} onClose={() => setAnordnen(false)} onEntfernen={uebungen.length > 1 ? uebungEntfernen : undefined} onTausche={uebungTauschen} />

      <EditSheet title={typBlatt !== null ? `Satz ${typBlatt + 1}` : "Satz"} open={typBlatt !== null} onClose={() => setTypBlatt(null)} instant>
        {SATZ_TYPEN.map((t) => (
          <button key={t.key} type="button" className="btn btn-quiet" aria-pressed={typBlatt !== null && (aktiv?.sets[typBlatt]?.typ ?? "normal") === t.key} onClick={() => typBlatt !== null && typSetzen(typBlatt, t.key)}>{t.label}</button>
        ))}
        {typBlatt !== null && (
          <>
            <button type="button" className="btn btn-quiet" onClick={() => satzDuplizieren(typBlatt)}>Satz duplizieren</button>
            {(aktiv?.sets.length ?? 0) > 1 && <button type="button" className="btn btn-quiet" onClick={() => { const i = typBlatt; setTypBlatt(null); void satzLoeschen(i); }}>Satz löschen</button>}
          </>
        )}
      </EditSheet>

      <UebungsBlatt b={bild.b} offen={!!bild.b} onClose={bild.schliessen} />

      {!edit && unten && <div className="kraft-stapel">{unten}</div>}

      {edit && bearbeitet && aktiv && (
        <Tastenblock
          feld={edit.feld}
          wert={edit.feld === "kg" ? bearbeitet.kg : edit.feld === "reps" ? bearbeitet.reps : bearbeitet.rpe ?? 0}
          schritt={schrittGueltig}
          stufen={geraet === "kettlebell" ? KB_STUFEN : null}
          alternativen={alternativen}
          onSchritt={(n) => { setSchrittWahl((w) => ({ ...w, [geraet]: n })); lsSet(`kraft-schritt-${geraet}`, String(n)); }}
          vorher={edit.s > 0 ? (edit.feld === "kg" ? aktiv.sets[edit.s - 1].kg : edit.feld === "reps" ? aktiv.sets[edit.s - 1].reps : aktiv.sets[edit.s - 1].rpe) : null}
          onChange={(v) => wertAendern(edit.s, edit.feld, v)}
          onFeld={(f) => setEdit({ s: edit.s, feld: f === "rpe" && !proSatz ? "kg" : f })}
          onFertig={() => setEdit(null)}
          oben={unten}
        />
      )}
    </>
  );
}

const STANDARD_KG: Record<string, number> = { kettlebell: 12, kurzhantel: 10, langhantel: 20, maschine: 20, kabel: 10, koerper: 0 };

export const waehle = (u: BibUebung) => ({ name: u.name, kb: u.geraet === "kettlebell", pair: false, sets: 3, reps: /swing/i.test(u.name) ? 15 : 10, kg: STANDARD_KG[u.geraet] ?? 0 });
