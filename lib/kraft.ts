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
};

export type WSet = {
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
};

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

// Gewicht-Anzeige: bei Paar 2 × kg
export const gewichtText = (kg: number, pair: boolean) => (kg <= 0 ? "Körpergewicht" : pair ? `2 × ${fmtKg(kg)} kg` : `${fmtKg(kg)} kg`);
export const fmtKg = (kg: number) => String(Math.round(kg * 10) / 10).replace(".", ",");
export const volumen = (s: Pick<WSet, "weight_kg" | "reps" | "pair">[]) => s.reduce((a, x) => a + x.weight_kg * (x.pair ? 2 : 1) * x.reps, 0);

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
const istKraft = (a: GarminAct) => {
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
