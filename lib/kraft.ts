// Krafttraining loggen (Konzept: docs/konzept-krafttraining-log.md).
// Zählt NIE selbst in Belastung, Intensität oder Trainingstage: das tut weiter nur die Garmin-Aktivität.
// Verknüpfung Log ↔ Garmin-Aktivität: ein Eintrag im Verlauf, keine doppelte Zählung.
import { sportOfGarmin } from "@/lib/training";
import type { Phase } from "@/lib/cycle";

export type LinkState = "keine" | "auto" | "vorschlag" | "manuell" | "getrennt";

export type Workout = {
  id: string;
  day: string;
  started_at: string;
  ended_at: string | null;
  name: string | null;
  template_id: string | null;
  effort: number | null;
  note: string | null;
  garmin_activity_id: number | null;
  link_state: LinkState;
  karate?: KarateErledigt[] | null; // abgehakte Karate-Einträge der Vorlage (Migration 20261217090000)
};
export type KarateErledigt = { ref: string; name: string; reps: number };

export type WSet = {
  grp?: number | null;
  id: string;
  workout_id: string;
  exercise: string;
  pos: number;
  set_no: number;
  weight_kg: number;
  reps: number;
  pair: boolean;
  rpe: number | null;
  done_at: string | null;
  set_type?: SatzTyp | null;
};

export type SatzTyp = "normal" | "warm" | "versagen" | "drop";
export const SATZ_TYPEN: { key: SatzTyp; label: string; kurz: string }[] = [
  { key: "normal", label: "Arbeitssatz", kurz: "" },
  { key: "warm", label: "Aufwärmsatz", kurz: "A" },
  { key: "versagen", label: "Bis zum Versagen", kurz: "V" },
  { key: "drop", label: "Drop-Satz", kurz: "D" },
];

export type GarminAct = {
  activity_id: number;
  type_key: string | null;
  name: string | null;
  start_local: string | null;
  duration_s: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  hr_zones?: number[] | null;
  sport_override?: string | null;
};

import { KATALOG } from "@/lib/uebungenKatalog";

// Kettlebell-Übung? Name in der Startauswahl nur bei anderem Gerät → nein; unbekannte (eigene, importierte) Namen → ja
export const istKettlebell = (voll: string) => {
  // „Aufrechtes Rudern (Langhantel)“: Gerät in Klammern steht für gleichnamige Übungen
  const mg = voll.match(/^(.*) \((Körpergewicht|Kurzhantel|Langhantel|Kettlebell|Maschine|Sonstiges)\)$/);
  const name = mg ? mg[1] : voll;
  if (mg) return mg[2] === "Kettlebell";
  const m = KATALOG.filter((k) => k.name.toLowerCase() === name.toLowerCase());
  return m.length === 0 || m.some((k) => k.geraet === "kettlebell");
};

// Übungen zum Starten (nicht mehr genutzt, Startauswahl steht in uebungenKatalog.ts) (Name, Gerät, Paar als Voreinstellung). Eigene Übungen lassen sich in der Einheit ergänzen.
export const START_UEBUNGEN: { name: string; kb: boolean; pair: boolean; sets: number; reps: number; kg: number }[] = [
  { name: "Goblet Squat", kb: true, pair: false, sets: 3, reps: 10, kg: 16 },
  { name: "Kettlebell Swing", kb: true, pair: false, sets: 3, reps: 15, kg: 16 },
  { name: "Clean & Press", kb: true, pair: true, sets: 3, reps: 6, kg: 12 },
  { name: "Rumänisches Kreuzheben", kb: true, pair: false, sets: 3, reps: 8, kg: 16 },
  { name: "Ausfallschritt", kb: true, pair: false, sets: 3, reps: 10, kg: 12 },
  { name: "Türkischer Aufstieg", kb: true, pair: false, sets: 3, reps: 3, kg: 8 },
  { name: "Liegestütz", kb: false, pair: false, sets: 3, reps: 8, kg: 0 },
];

// Übliche Kettlebell-Stufen in kg
export const KB_STUFEN = [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32];
export const naechsteStufe = (kg: number) => KB_STUFEN.find((s) => s > kg) ?? kg;

// Gewichtsstufen je Gerät: erste Zahl ist die Vorgabe, die zweite die Alternative (umschaltbar im Tastenblock).
// Kettlebells springen auf die nächste echte Größe (KB_STUFEN), alle anderen in festen Schritten.
export const GERAET_SCHRITTE: Record<string, number[]> = {
  kettlebell: [2],
  kurzhantel: [2, 2.5],
  langhantel: [2.5, 5],
  maschine: [2.5, 5],
  kabel: [2.5, 5],
  koerper: [1, 2.5],
  sonstiges: [2.5, 5],
};
export const schritteFuer = (geraet: string | null) => GERAET_SCHRITTE[geraet ?? "sonstiges"] ?? GERAET_SCHRITTE.sonstiges;

// ---- Rekorde ----
// Vergleich mit allen früheren Sätzen derselben Übung (Gesamtgewicht, bei Paar beide Bells). Aufwärmsätze zählen nicht.
export type RekordArt = "gewicht" | "wdh" | "1rm";
export const REKORD_TEXT: Record<RekordArt, string> = { gewicht: "Schwerstes Gewicht", wdh: "Beste Wiederholungen", "1rm": "Neues geschätztes 1RM" };
export type RekordSatz = { kg: number; reps: number };
const e1rm = (x: RekordSatz) => x.kg * (1 + x.reps / 30);
export function rekordArt(s: RekordSatz, vorher: RekordSatz[]): RekordArt | null {
  if (!vorher.length || s.reps < 1) return null;
  if (s.kg <= 0) return s.reps > Math.max(...vorher.map((h) => h.reps)) ? "wdh" : null;
  if (s.kg > Math.max(...vorher.map((h) => h.kg))) return "gewicht";
  const gleich = vorher.filter((h) => h.kg === s.kg);
  if (gleich.length && s.reps > Math.max(...gleich.map((h) => h.reps))) return "wdh";
  if (s.reps <= 12 && e1rm(s) > Math.max(...vorher.map(e1rm)) + 0.01) return "1rm";
  return null;
}

// Gewicht-Anzeige: bei Paar 2 × kg
export const gewichtText = (kg: number, pair: boolean) => (kg <= 0 ? "Körpergewicht" : pair ? `2 × ${fmtKg(kg)} kg` : `${fmtKg(kg)} kg`);
export const fmtKg = (kg: number) => String(Math.round(kg * 10) / 10).replace(".", ",");
// Aufwärmsätze zählen nicht ins Volumen
export const volumen = (s: (Pick<WSet, "weight_kg" | "reps" | "pair"> & { set_type?: SatzTyp | null })[]) => s.reduce((a, x) => a + (x.set_type === "warm" ? 0 : x.weight_kg * (x.pair ? 2 : 1) * x.reps), 0);

// Anstrengung 1–10 in einfachen Worten
export const ANSTRENGUNG: Record<number, string> = {
  1: "sehr leicht", 2: "sehr leicht", 3: "leicht", 4: "leicht", 5: "mittel", 6: "mittel",
  7: "fordernd, 3 Wiederholungen hätten noch gepasst", 8: "hart, 2 Wiederholungen hätten noch gepasst",
  9: "sehr hart, 1 Wiederholung hätte noch gepasst", 10: "alles gegeben",
};

// ---- Abgleich mit Garmin ----
// Lokale Zeit als Minuten seit Epoche (naiv, wie Garmins start_local)
const naive = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return NaN;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 60000;
};
export const localNaive = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const TOLERANZ_MIN = 15;
export const istKraft = (a: GarminAct) => {
  if (a.sport_override === "ignorieren") return false;
  const k = a.type_key ?? "";
  return sportOfGarmin(k) === "kettlebell" || /cardio|fitness|training|gym/.test(k) || a.sport_override === "kettlebell";
};

export type Treffer = { act: GarminAct; ueberlappung: number }; // Minuten

// Passende Garmin-Aktivitäten zu einem Log, beste zuerst. Bereits verknüpfte (außer mit diesem Log) bleiben draußen.
export function garminKandidaten(w: Pick<Workout, "id" | "started_at" | "ended_at">, acts: GarminAct[], vergeben: Map<number, string>): Treffer[] {
  const start = naive(localNaive(new Date(w.started_at)));
  const ende = naive(localNaive(new Date(w.ended_at ?? w.started_at)));
  const dauer = Math.max(1, ende - start);
  const out: Treffer[] = [];
  for (const a of acts) {
    if (!a.start_local || !istKraft(a)) continue;
    const owner = vergeben.get(a.activity_id);
    if (owner && owner !== w.id) continue;
    const s = naive(a.start_local);
    const e = s + (a.duration_s ?? 0) / 60;
    const ue = Math.min(ende + TOLERANZ_MIN, e) - Math.max(start - TOLERANZ_MIN, s);
    if (ue >= 0.5 * Math.min(dauer, Math.max(1, e - s))) out.push({ act: a, ueberlappung: ue });
  }
  return out.sort((x, y) => y.ueberlappung - x.ueberlappung);
}

// Entscheidung: genau ein Treffer → automatisch; mehrere → größte Überlappung als Vorschlag zur Bestätigung
export function abgleich(treffer: Treffer[]): { activity_id: number; state: "auto" | "vorschlag" } | null {
  if (!treffer.length) return null;
  return { activity_id: treffer[0].act.activity_id, state: treffer.length === 1 ? "auto" : "vorschlag" };
}

// Puls je Satz: Fenster zwischen dem Abhaken zweier Sätze wäre nötig; Garmin liefert hier nur Durchschnittswerte. Deshalb nur Einheit gesamt.

// ---- Gewichtsvorschlag (nur Vorschlag, mit Begründung; Zyklus nur als Hinweis) ----
export type Vorschlag = { kg: number; reps: number; text: string; gruende: string[] };

export function vorschlag(opts: {
  exercise: string;
  kb: boolean;
  pair: boolean;
  zielReps: number;
  verlauf: { workout_id: string; weight_kg: number; reps: number; rpe: number | null }[]; // neueste zuerst
  effort: Map<string, number | null>; // Anstrengung je Einheit
  schwachErholung: string | null;
  phase: Phase | null;
}): Vorschlag | null {
  const ids: string[] = [];
  for (const s of opts.verlauf) if (!ids.includes(s.workout_id)) ids.push(s.workout_id);
  if (!ids.length) return null;
  const letzte = opts.verlauf.filter((s) => s.workout_id === ids[0]);
  const kg = Math.max(...letzte.map((s) => s.weight_kg));
  const gruende: string[] = [];
  const geschafft = (id: string) => opts.verlauf.filter((s) => s.workout_id === id).every((s) => s.reps >= opts.zielReps);
  const leicht = (id: string) => (opts.effort.get(id) ?? 7) <= 8;
  const zweiMal = ids.length >= 2 && ids.slice(0, 2).every((id) => geschafft(id) && leicht(id));
  let neu = kg;
  let text = `${gewichtText(kg, opts.pair)}, ${opts.zielReps} Wdh. halten`;
  if (opts.schwachErholung) {
    gruende.push(`Erholung heute niedrig: ${opts.schwachErholung}`);
  } else if (zweiMal && kg > 0) {
    neu = opts.kb ? naechsteStufe(kg) : Math.round((kg + 2.5) * 2) / 2;
    if (neu > kg) {
      text = `${gewichtText(neu, opts.pair)}, ${opts.zielReps} Wdh. probieren`;
      gruende.push(`Die letzten 2 Einheiten: alle Wiederholungen geschafft, Anstrengung höchstens 8`);
    }
  } else {
    gruende.push(geschafft(ids[0]) ? "Letztes Mal geschafft, noch nicht zweimal in Folge" : "Letztes Mal nicht alle Wiederholungen geschafft");
  }
  if (opts.phase === "luteal-spaet" || opts.phase === "menstruation") gruende.push("Zyklus: Phase, in der Training oft schwerer fällt (Hinweis, ändert das Gewicht nicht)");
  return { kg: neu, reps: opts.zielReps, text, gruende };
}

// ---- Supersätze und Reihenfolge ----
// `gruppe` = Nummer eines Supersatzes (Übungen direkt nacheinander, abwechselnd, Pause erst nach der Runde); null = einzeln.
// Gruppen sind immer zusammenhängend und haben mindestens zwei Übungen.
export type MitGruppe = { gruppe: number | null };

export function gruppeBereinigen<T extends MitGruppe>(liste: T[]): T[] {
  const out = liste.map((x) => ({ ...x }));
  let naechste = Math.max(0, ...out.map((x) => x.gruppe ?? 0)) + 1;
  // getrennte Abschnitte derselben Nummer bekommen eigene Nummern
  const gesehen = new Set<number>();
  for (let i = 0; i < out.length; i++) {
    const g = out[i].gruppe;
    if (g === null) continue;
    if (i > 0 && out[i - 1].gruppe === g) continue;
    if (gesehen.has(g)) {
      const neu = naechste++;
      for (let j = i; j < out.length && out[j].gruppe === g; j++) out[j].gruppe = neu;
    } else gesehen.add(g);
  }
  // Einzelne Reste lösen
  for (let i = 0; i < out.length; i++) {
    const g = out[i].gruppe;
    if (g !== null && out[i - 1]?.gruppe !== g && out[i + 1]?.gruppe !== g) out[i].gruppe = null;
  }
  return out;
}

// Übung i mit der nächsten verbinden
export function verbinde<T extends MitGruppe>(liste: T[], i: number): T[] {
  if (i < 0 || i >= liste.length - 1) return liste;
  const a = liste[i].gruppe;
  const b = liste[i + 1].gruppe;
  const ziel = a ?? b ?? Math.max(0, ...liste.map((x) => x.gruppe ?? 0)) + 1;
  return gruppeBereinigen(liste.map((x, j) => (j === i || j === i + 1 || (b !== null && x.gruppe === b) ? { ...x, gruppe: ziel } : x)));
}

// Verbindung zwischen i und der nächsten lösen
export function loese<T extends MitGruppe>(liste: T[], i: number): T[] {
  const g = liste[i]?.gruppe ?? null;
  if (g === null || liste[i + 1]?.gruppe !== g) return liste;
  const neu = Math.max(0, ...liste.map((x) => x.gruppe ?? 0)) + 1;
  return gruppeBereinigen(liste.map((x, j) => (j > i && x.gruppe === g ? { ...x, gruppe: neu } : x)));
}

export function verschiebe<T extends MitGruppe>(liste: T[], i: number, richtung: -1 | 1): T[] {
  const j = i + richtung;
  if (j < 0 || j >= liste.length) return liste;
  const l = liste.slice();
  [l[i], l[j]] = [l[j], l[i]];
  return gruppeBereinigen(l);
}

// Beschriftung A1, A2, B1 … je Position (null bei Einzelübung)
export function gruppenLabels(liste: MitGruppe[]): (string | null)[] {
  const buchstaben = new Map<number, string>();
  const zaehler = new Map<number, number>();
  return liste.map((x) => {
    if (x.gruppe === null) return null;
    if (!buchstaben.has(x.gruppe)) buchstaben.set(x.gruppe, String.fromCharCode(65 + buchstaben.size));
    const n = (zaehler.get(x.gruppe) ?? 0) + 1;
    zaehler.set(x.gruppe, n);
    return buchstaben.get(x.gruppe)! + n;
  });
}

// Mitglieder (Indizes) des Supersatzes, zu dem Position i gehört
export const gruppeVon = (liste: MitGruppe[], i: number): number[] => {
  const g = liste[i]?.gruppe ?? null;
  return g === null ? [i] : liste.map((x, j) => (x.gruppe === g ? j : -1)).filter((j) => j >= 0);
};

// ---- Karate geübt: Tagessumme je Technik (karate_uebung) ----
// Kombi-Übungen zählen die Wiederholungen aller Sätze mit; Karate-Einträge der Vorlage kommen aus workouts.karate.
export type TechnikSatz = { exercise: string; reps: number };
export function karateSummen(saetze: TechnikSatz[], technikVon: (name: string) => string | null, erledigt: KarateErledigt[] = []): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of saetze) { const t = technikVon(s.exercise); if (t) m.set(t, (m.get(t) ?? 0) + s.reps); }
  for (const k of erledigt) if (k.ref) m.set(k.ref, (m.get(k.ref) ?? 0) + k.reps);
  return m;
}
// Unterschied vorher → nachher je Technik (nur ≠ 0)
export function karateDifferenz(vorher: Map<string, number>, nachher: Map<string, number>): Map<string, number> {
  const d = new Map<string, number>();
  for (const k of new Set([...vorher.keys(), ...nachher.keys()])) { const x = (nachher.get(k) ?? 0) - (vorher.get(k) ?? 0); if (x) d.set(k, x); }
  return d;
}
