"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import UebungsAuswahl from "@/components/training/kraft/UebungsAuswahl";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { durationText } from "@/lib/garmin";
import { anzeigeName, useBibliothek, type Uebung as BibUebung } from "@/lib/uebungen";
import { garminAbgleichen } from "@/lib/kraftGarmin";
import {
  ANSTRENGUNG, SATZ_TYPEN, fmtKg, garminKandidaten, gruppeBereinigen, gruppenLabels, karateDifferenz, karateSummen, loese, verbinde, verschiebe,
  type GarminAct, type KarateErledigt, type SatzTyp, type Workout, type WSet,
} from "@/lib/kraft";

// Beendete Einheit nachträglich bearbeiten: Tag und Zeiten, Sätze und Übungen (hinzufügen, ändern, entfernen, tauschen,
// anordnen, Supersatz), Karate, Anstrengung, Notiz, ganze Einheit löschen. Jede Änderung speichert sofort.
// Belastung, Intensität und Trainingstage kommen nur aus Garmin und ändern sich nie. Muskelerholung rechnet sich aus den Sätzen neu.
// „Karate geübt“ (karate_uebung, Tagessumme je Technik) wird um die Differenz auf dem Tag der Einheit korrigiert.
const STANDARD_KG: Record<string, number> = { kettlebell: 12, kurzhantel: 10, langhantel: 20, maschine: 20, kabel: 10, koerper: 0 };

type Frage = { titel: string; zeilen: [string, string][]; ok: string; run: () => Promise<void> };
type Zeile = { name: string; gruppe: number | null };

const hhmm = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const stamp = (tag: string, zeit: string) => new Date(`${tag}T${zeit}:00`);

export default function Nachbearbeiten({ workout, onClose, onGeaendert }: { workout: Workout | null; onClose: () => void; onGeaendert: () => void }) {
  const sb = supabase();
  const { liste: bib } = useBibliothek();
  const [w, setW] = useState<Workout | null>(null);
  const [liste, setListe] = useState<WSet[]>([]);
  const [notiz, setNotiz] = useState("");
  const [fehler, setFehler] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const [tausch, setTausch] = useState<string | null>(null);
  const [neu, setNeu] = useState(false);
  const [frage, setFrage] = useState<Frage | null>(null);
  const [garminFrage, setGarminFrage] = useState<GarminAct | null>(null);
  const bearbeitet = useRef(false);

  const technikVon = useCallback((name: string) => bib.find((x) => x.technik && (x.name === name || anzeigeName(x, bib) === name))?.technik ?? null, [bib]);

  const laden = useCallback(async () => {
    if (!sb || !workout) return;
    const [a, b] = await Promise.all([
      sb.from("workouts").select("*").eq("id", workout.id).maybeSingle(),
      sb.from("workout_sets").select("*").eq("workout_id", workout.id).order("pos").order("set_no"),
    ]);
    if (a.data) setW(a.data as Workout);
    setListe(((b.data ?? []) as WSet[]));
  }, [sb, workout]);

  useEffect(() => {
    if (!workout) { setW(null); return; }
    bearbeitet.current = false;
    setW(workout);
    setNotiz(workout.note ?? "");
    setFehler("");
    setMenu(null);
    setFrage(null);
    setGarminFrage(null);
    void laden();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workout?.id]);

  if (!workout || !w || !sb) return null;

  const fertig = () => { if (bearbeitet.current) onGeaendert(); onClose(); };
  const fehlerMeldung = (text: string, e: { message: string } | null) => { if (e) setFehler(`${text}: ${e.message}`); return !e; };
  const geaendert = () => { bearbeitet.current = true; };

  // ---- Karate geübt ----
  const summen = (sets: WSet[], k: KarateErledigt[] | null | undefined = w.karate) => karateSummen(sets.map((s) => ({ exercise: s.exercise, reps: s.reps })), technikVon, k ?? []);
  const buchen = async (diff: Map<string, number>, tag: string) => {
    for (const [ref, d] of diff) {
      const { data } = await sb.from("karate_uebung").select("reps").eq("item_key", ref).eq("day", tag).maybeSingle();
      const reps = Math.max(0, ((data as { reps: number } | null)?.reps ?? 0) + d);
      await sb.from("karate_uebung").upsert({ item_key: ref, day: tag, reps }, { onConflict: "user_id,item_key,day" });
    }
  };
  const diffText = (diff: Map<string, number>) => {
    const sum = Array.from(diff.values()).reduce((a, x) => a + x, 0);
    return `${sum > 0 ? "+" : "−"}${Math.abs(sum)} Wdh. am ${new Date(w.day + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })}`;
  };
  // Folgen auf Karate geübt gegenüber dem Stand vor der Änderung
  const karateAnpassen = async (vorher: WSet[], nachher: WSet[]) => buchen(karateDifferenz(summen(vorher), summen(nachher)), w.day);

  // ---- Sätze ----
  const aendern = async (s: WSet, patch: Partial<WSet>) => {
    const vorher = liste;
    const nachher = liste.map((x) => (x.id === s.id ? { ...x, ...patch } : x));
    setListe(nachher);
    const { error } = await sb.from("workout_sets").update(patch).eq("id", s.id);
    if (error) return setFehler(error.message.includes("set_type") ? "Satztypen gehen erst nach der Migration 20261212090000." : "Speichern fehlgeschlagen: " + error.message);
    geaendert();
    if (patch.reps !== undefined) await karateAnpassen(vorher, nachher);
  };
  const satzLoeschen = async (s: WSet) => {
    const vorher = liste;
    const nachher = liste.filter((x) => x.id !== s.id);
    setListe(nachher);
    if (!fehlerMeldung("Löschen fehlgeschlagen", (await sb.from("workout_sets").delete().eq("id", s.id)).error)) return;
    geaendert();
    await karateAnpassen(vorher, nachher);
    await laden();
  };
  const satzDazu = async (name: string) => {
    const gleich = liste.filter((x) => x.exercise === name);
    const l = gleich[gleich.length - 1];
    if (!l) return;
    const row = { workout_id: w.id, exercise: name, pos: l.pos, set_no: Math.max(...gleich.map((x) => x.set_no)) + 1, weight_kg: l.weight_kg, reps: l.reps, pair: l.pair, rpe: null, done_at: w.ended_at ?? new Date().toISOString(), ...(l.grp != null ? { grp: l.grp } : {}) };
    const { data, error } = await sb.from("workout_sets").insert(row).select("*").single();
    if (!fehlerMeldung("Satz konnte nicht angelegt werden", error)) return;
    geaendert();
    await karateAnpassen(liste, [...liste, data as WSet]);
    await laden();
  };

  // ---- Übungen ----
  const uebungDazu = async (name: string, geraet: string | null) => {
    const kb = geraet === "kettlebell";
    const { data } = await sb.from("workout_sets").select("*").eq("exercise", name).not("done_at", "is", null).neq("workout_id", w.id).order("done_at", { ascending: false }).limit(40);
    const rows = ((data ?? []) as WSet[]).filter((r) => r.set_type !== "warm");
    const letzte = rows.length ? rows.filter((r) => r.workout_id === rows[0].workout_id).sort((a, b) => a.set_no - b.set_no) : [];
    const pos = liste.length ? Math.max(...liste.map((x) => x.pos)) + 1 : 0;
    const zeit = w.ended_at ?? new Date().toISOString(); // Zeitpunkt = Ende der Einheit, damit die Erholung stimmt
    const neue = (letzte.length ? letzte.map((r) => ({ kg: Number(r.weight_kg), reps: r.reps, pair: r.pair })) : Array.from({ length: 3 }, () => ({ kg: STANDARD_KG[geraet ?? ""] ?? (kb ? 12 : 0), reps: /swing/i.test(name) ? 15 : 10, pair: false })))
      .map((x, i) => ({ workout_id: w.id, exercise: name, pos, set_no: i + 1, weight_kg: x.kg, reps: x.reps, pair: x.pair, rpe: null, done_at: zeit }));
    const { data: neu2, error } = await sb.from("workout_sets").insert(neue).select("*");
    if (!fehlerMeldung("Übung konnte nicht angelegt werden", error)) return;
    geaendert();
    await karateAnpassen(liste, [...liste, ...((neu2 ?? []) as WSet[])]);
    await laden();
  };
  const entfernen = async (name: string) => {
    const nachher = liste.filter((x) => x.exercise !== name);
    const diff = karateDifferenz(summen(liste), summen(nachher));
    const tun = async () => {
      setFrage(null);
      if (!fehlerMeldung("Entfernen fehlgeschlagen", (await sb.from("workout_sets").delete().eq("workout_id", w.id).eq("exercise", name)).error)) return;
      geaendert();
      await buchen(diff, w.day);
      setMenu(null);
      await laden();
    };
    if (!diff.size) return tun();
    setFrage({ titel: `${name} entfernen?`, zeilen: [["Sätze", `${liste.filter((x) => x.exercise === name).length} werden gelöscht`], ["Karate geübt", diffText(diff)], ["Muskelerholung", "wird neu geschätzt"]], ok: "Entfernen", run: tun });
  };
  const tauschen = async (alt: string, neuName: string) => {
    const nachher = liste.map((x) => (x.exercise === alt ? { ...x, exercise: neuName } : x));
    const diff = karateDifferenz(summen(liste), summen(nachher));
    if (!fehlerMeldung("Tauschen fehlgeschlagen", (await sb.from("workout_sets").update({ exercise: neuName }).eq("workout_id", w.id).eq("exercise", alt)).error)) return;
    geaendert();
    await buchen(diff, w.day);
    setMenu(null);
    await laden();
  };

  // Reihenfolge und Supersätze: Übungen in Reihenfolge von pos, Gruppen wie im Live-Modus
  const zeilen: Zeile[] = (() => {
    const out: Zeile[] = [];
    for (const s of liste) if (!out.some((z) => z.name === s.exercise)) out.push({ name: s.exercise, gruppe: s.grp ?? null });
    return out;
  })();
  const labels = gruppenLabels(zeilen);
  const anordnen = async (neu2: Zeile[]) => {
    for (let k = 0; k < neu2.length; k++) {
      const row = { pos: k, grp: neu2[k].gruppe };
      const { error } = await sb.from("workout_sets").update(row).eq("workout_id", w.id).eq("exercise", neu2[k].name);
      if (error) await sb.from("workout_sets").update({ pos: k }).eq("workout_id", w.id).eq("exercise", neu2[k].name);
    }
    geaendert();
    await laden();
  };

  // ---- Einheit ----
  const einheit = async (patch: { effort?: number | null; note?: string | null }) => {
    const { error } = await sb.from("workouts").update(patch).eq("id", w.id);
    if (fehlerMeldung("Speichern fehlgeschlagen", error)) { geaendert(); setW({ ...w, ...patch }); }
  };

  // Garmin nach Zeitänderung: manuell Verbundenes bleibt, sonst prüfen, ob die Aktivität noch passt
  const garminPruefen = async (w2: Workout) => {
    if (w2.garmin_activity_id && w2.link_state !== "manuell") {
      const { data } = await sb.from("garmin_activities").select("activity_id, type_key, name, start_local, duration_s, avg_hr, max_hr, sport_override").eq("activity_id", w2.garmin_activity_id).maybeSingle();
      const a = data as GarminAct | null;
      if (!a || !garminKandidaten(w2, [a], new Map()).length) setGarminFrage(a ?? { activity_id: w2.garmin_activity_id, type_key: null, name: null, start_local: null, duration_s: null, avg_hr: null, max_hr: null });
      else setGarminFrage(null);
    } else if (!w2.garmin_activity_id && w2.link_state === "keine") {
      await garminAbgleichen(w2);
    }
  };
  const garminTrennen = async () => {
    await sb.from("workouts").update({ garmin_activity_id: null, link_state: "keine" }).eq("id", w.id);
    setGarminFrage(null);
    const { data } = await sb.from("workouts").select("*").eq("id", w.id).single();
    if (data) await garminAbgleichen(data as Workout);
    geaendert();
    await laden();
  };
  const garminBehalten = async () => {
    await sb.from("workouts").update({ link_state: "manuell" }).eq("id", w.id);
    setGarminFrage(null);
    geaendert();
    await laden();
  };

  const zeitAendern = async (tag: string, von: string, bis: string) => {
    if (!tag || !von) return;
    const start = stamp(tag, von);
    let ende = bis ? stamp(tag, bis) : null;
    if (Number.isNaN(start.getTime()) || (ende && Number.isNaN(ende.getTime()))) return;
    if (ende && ende <= start) return setFehler("Das Ende liegt vor dem Start.");
    setFehler("");
    const patch = { day: tag, started_at: start.toISOString(), ended_at: ende ? ende.toISOString() : w.ended_at };
    if (patch.day === w.day && patch.started_at === w.started_at && patch.ended_at === w.ended_at) return;
    const { error } = await sb.from("workouts").update(patch).eq("id", w.id);
    if (!fehlerMeldung("Speichern fehlgeschlagen", error)) return;
    // Tag gewechselt: Karate geübt zieht mit um
    if (tag !== w.day) {
      const s = summen(liste);
      await buchen(new Map(Array.from(s, ([k, v]) => [k, -v])), w.day);
      await buchen(s, tag);
    }
    // Sätze liegen zeitlich am Ende der Einheit
    if (patch.ended_at !== w.ended_at && patch.ended_at) await sb.from("workout_sets").update({ done_at: patch.ended_at }).eq("workout_id", w.id);
    const w2 = { ...w, ...patch } as Workout;
    setW(w2);
    geaendert();
    await garminPruefen(w2);
    await laden();
  };

  // ---- Karate-Einträge der Vorlage ----
  const karateReps = async (i: number, reps: number | null) => {
    const alt = w.karate ?? [];
    const neuK = reps === null ? alt.filter((_, j) => j !== i) : alt.map((k, j) => (j === i ? { ...k, reps } : k));
    const diff = karateDifferenz(summen(liste, alt), summen(liste, neuK));
    const { error } = await sb.from("workouts").update({ karate: neuK }).eq("id", w.id);
    if (!fehlerMeldung("Speichern fehlgeschlagen", error)) return;
    await buchen(diff, w.day);
    geaendert();
    setW({ ...w, karate: neuK });
  };

  // ---- Ganze Einheit löschen ----
  const einheitLoeschen = () => {
    const alle = summen(liste);
    const diff = new Map(Array.from(alle, ([k, v]) => [k, -v]));
    setFrage({
      titel: "Einheit löschen?",
      zeilen: [["Sätze", `${liste.length} werden gelöscht`], ...(diff.size ? [["Karate geübt", diffText(diff)] as [string, string]] : []), ["Garmin", "Aktivität bleibt, wird ein Training ohne Log"]],
      ok: "Löschen",
      run: async () => {
        setFrage(null);
        if (!fehlerMeldung("Löschen fehlgeschlagen", (await sb.from("workouts").delete().eq("id", w.id)).error)) return;
        await buchen(diff, w.day);
        onGeaendert();
        onClose();
      },
    });
  };

  const zahl = (t: string) => { const n = parseFloat(t.replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
  const naechster = (t: SatzTyp): SatzTyp => SATZ_TYPEN[(SATZ_TYPEN.findIndex((x) => x.key === t) + 1) % SATZ_TYPEN.length].key;
  const bibWahl = (u: BibUebung) => u.name; // wie im Live-Modus

  return (
    <>
      <EditSheet title="Einheit bearbeiten" open={!!workout} onClose={fertig} instant error={fehler}>
        <div className="kraft-zeit">
          <label className="stack"><span className="eyebrow">Tag</span><input className="input" type="date" max={isoDay()} defaultValue={w.day} key={"d" + w.day} onBlur={(e) => zeitAendern(e.target.value, hhmm(w.started_at), hhmm(w.ended_at))} /></label>
          <label className="stack"><span className="eyebrow">Start</span><input className="input" type="time" defaultValue={hhmm(w.started_at)} key={"s" + w.started_at} onBlur={(e) => zeitAendern(w.day, e.target.value, hhmm(w.ended_at))} /></label>
          <label className="stack"><span className="eyebrow">Ende</span><input className="input" type="time" defaultValue={hhmm(w.ended_at)} key={"e" + w.ended_at} onBlur={(e) => zeitAendern(w.day, hhmm(w.started_at), e.target.value)} /></label>
        </div>

        {garminFrage && (
          <div className="card kraft-frage">
            <span className="chip chip-warn">Garmin passt nicht mehr</span>
            <span className="row-strong">{garminFrage.name ?? "Aktivität"}{garminFrage.start_local ? ` · ${garminFrage.start_local.slice(11, 16)}` : ""}</span>
            {garminFrage.duration_s ? <span className="meta">{durationText(garminFrage.duration_s)}{garminFrage.avg_hr ? ` · Ø Puls ${garminFrage.avg_hr}` : ""}</span> : null}
            <div className="footer-links left">
              <button type="button" className="btn btn-soft" onClick={garminTrennen}>Trennen</button>
              <button type="button" className="btn btn-dark" onClick={garminBehalten}>Behalten</button>
            </div>
          </div>
        )}

        {zeilen.map((z, zi) => {
          const sets = liste.filter((s) => s.exercise === z.name);
          const mitNaechster = z.gruppe !== null && zeilen[zi + 1]?.gruppe === z.gruppe;
          return (
            <div key={z.name} className="stack kraft-uebung">
              <div className="card-row">
                <span className="row-strong">{labels[zi] ? `${labels[zi]} · ` : ""}{z.name}</span>
                <button type="button" className="btn btn-link" aria-label={`${z.name}: Menü`} aria-expanded={menu === z.name} onClick={() => setMenu(menu === z.name ? null : z.name)}>⋯</button>
              </div>
              {menu === z.name && (
                <div className="footer-links left kraft-menue">
                  <button type="button" className="btn btn-soft" onClick={() => setTausch(z.name)}>Tauschen</button>
                  {zi > 0 && <button type="button" className="btn btn-soft" onClick={() => anordnen(verschiebe(zeilen, zi, -1))}>Nach oben</button>}
                  {zi < zeilen.length - 1 && <button type="button" className="btn btn-soft" onClick={() => anordnen(verschiebe(zeilen, zi, 1))}>Nach unten</button>}
                  {zi < zeilen.length - 1 && <button type="button" className="btn btn-soft" onClick={() => anordnen(mitNaechster ? loese(zeilen, zi) : gruppeBereinigen(verbinde(zeilen, zi)))}>{mitNaechster ? "Von nächster lösen" : "Mit nächster verbinden"}</button>}
                  <button type="button" className="btn btn-soft kraft-rot" onClick={() => entfernen(z.name)}>Entfernen</button>
                </div>
              )}
              {sets.map((s, i) => {
                const typ = s.set_type ?? "normal";
                return (
                  <div key={s.id} className="kraft-satz kraft-nach">
                    <button type="button" className="kraft-typ" data-typ={typ} aria-label={`Satz ${i + 1}: Satztyp wechseln`} onClick={() => aendern(s, { set_type: naechster(typ) })}>{SATZ_TYPEN.find((t) => t.key === typ)?.kurz || i + 1}</button>
                    <input className="input" inputMode="decimal" defaultValue={fmtKg(Number(s.weight_kg))} aria-label={`Gewicht Satz ${i + 1}${s.pair ? " je Kettlebell" : ""}`} onBlur={(e) => { const v = zahl(e.target.value); if (v !== null && v !== Number(s.weight_kg)) void aendern(s, { weight_kg: v }); }} />
                    <input className="input" inputMode="numeric" defaultValue={s.reps} aria-label={`Wiederholungen Satz ${i + 1}`} onBlur={(e) => { const v = zahl(e.target.value); if (v !== null && Math.round(v) !== s.reps) void aendern(s, { reps: Math.round(v) }); }} />
                    <button type="button" className="btn btn-link" aria-label={`Satz ${i + 1} löschen`} onClick={() => satzLoeschen(s)}>Löschen</button>
                  </div>
                );
              })}
              <button type="button" className="btn btn-quiet" onClick={() => satzDazu(z.name)}>+ Satz</button>
            </div>
          );
        })}

        <button type="button" className="btn btn-dark" onClick={() => setNeu(true)}>+ Übung hinzufügen</button>

        {(w.karate?.length ?? 0) > 0 && (
          <div className="stack">
            <span className="eyebrow">Karate</span>
            {w.karate!.map((k, i) => (
              <div key={k.ref + i} className="kraft-satz kraft-karate-zeile">
                <span className="row-strong">{k.name}</span>
                <input className="input" inputMode="numeric" defaultValue={k.reps} aria-label={`${k.name}: Wiederholungen`} onBlur={(e) => { const v = zahl(e.target.value); if (v !== null && Math.round(v) !== k.reps) void karateReps(i, Math.round(v)); }} />
                <button type="button" className="btn btn-link" aria-label={`${k.name} entfernen`} onClick={() => karateReps(i, null)}>Entfernen</button>
              </div>
            ))}
          </div>
        )}

        <span className="eyebrow">Anstrengung</span>
        <div className="kraft-skala" role="radiogroup" aria-label="Anstrengung von 1 bis 10">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={w.effort === n} className="pill" onClick={() => void einheit({ effort: n })}>{n}</button>
          ))}
        </div>
        <span className="meta">{w.effort ? ANSTRENGUNG[w.effort] : ""}</span>
        <textarea className="input" rows={2} value={notiz} onChange={(e) => setNotiz(e.target.value)} onBlur={() => einheit({ note: notiz.trim() || null })} aria-label="Notiz zur Einheit" />

        {frage && (
          <div className="card kraft-frage" role="alertdialog" aria-label={frage.titel}>
            <span className="row-strong">{frage.titel}</span>
            {frage.zeilen.map(([a, b]) => <div key={a} className="card-row"><span className="meta">{a}</span><span>{b}</span></div>)}
            <div className="footer-links left">
              <button type="button" className="btn btn-soft" onClick={() => setFrage(null)}>Abbrechen</button>
              <button type="button" className="btn btn-dark" onClick={() => void frage.run()}>{frage.ok}</button>
            </div>
          </div>
        )}

        <button type="button" className="btn btn-quiet kraft-rot" onClick={einheitLoeschen}>Einheit löschen</button>
      </EditSheet>

      <UebungsAuswahl open={neu} vorhanden={zeilen.map((z) => z.name)} onWahl={(u) => void uebungDazu(bibWahl(u), u.geraet)} onEigene={(n) => void uebungDazu(n, null)} onClose={() => setNeu(false)} />
      <UebungsAuswahl open={tausch !== null} vorhanden={zeilen.map((z) => z.name)} onWahl={(u) => { const alt = tausch; setTausch(null); if (alt) void tauschen(alt, bibWahl(u)); }} onEigene={(n) => { const alt = tausch; setTausch(null); if (alt) void tauschen(alt, n); }} onClose={() => setTausch(null)} />
    </>
  );
}

