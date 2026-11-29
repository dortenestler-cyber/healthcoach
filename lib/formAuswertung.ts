// Auswertungen nach HealthFit: Fitness, Ermüdung und Form, Pulszonen-Trend, Nutzen je Einheit, Jahresvergleich.
// Reine Berechnungen ohne Netzwerk. Grenzen sind Startwerte, keine Aussage zum Verletzungsrisiko.

import type { Activity } from "@/lib/garmin";
import type { Data } from "@/lib/insights";
import { cardioPerDay } from "@/lib/belastungZeit";
import { RATIO_HI, RATIO_LO } from "@/lib/trainingLoad";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const mondayOf = (iso: string) => addDays(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7));

// ---------- Fitness, Ermüdung, Form

export const FITNESS_TAGE = 42; // Fitness: gleitender Schnitt über etwa 6 Wochen
export const ERMUEDUNG_TAGE = 7; // Ermüdung: etwa 1 Woche

export type FormPunkt = { day: string; fitness: number; ermuedung: number; form: number };
export type FormZustand = "frisch" | "ausgeglichen" | "ermuedet";

// Fitness und Ermüdung als gleitende Mittel der Tagesbelastung (ruhige Skala in %), Form = Fitness − Ermüdung
export function fitnessForm(today: string, data: Data, alltag: boolean, tage = 90): { punkte: FormPunkt[]; enough: boolean } {
  const { perDay, first } = cardioPerDay(data, alltag);
  if (!first) return { punkte: [], enough: false };
  let ctl = 0;
  let atl = 0;
  const ka = 1 - Math.exp(-1 / FITNESS_TAGE);
  const kb = 1 - Math.exp(-1 / ERMUEDUNG_TAGE);
  const all: FormPunkt[] = [];
  for (let d = first; d <= today; d = addDays(d, 1)) {
    const v = perDay.get(d) ?? 0;
    ctl += (v - ctl) * ka;
    atl += (v - atl) * kb;
    all.push({ day: d, fitness: ctl, ermuedung: atl, form: ctl - atl });
  }
  return { punkte: all.slice(-tage), enough: all.length >= 28 };
}

export function formZustand(p: FormPunkt): FormZustand {
  const r = p.fitness > 0 ? p.ermuedung / p.fitness : 1;
  return r < RATIO_LO ? "frisch" : r > RATIO_HI ? "ermuedet" : "ausgeglichen";
}
export const FORM_NAMEN: Record<FormZustand, string> = { frisch: "Frisch", ausgeglichen: "Ausgeglichen", ermuedet: "Ermüdet" };

export function formSatz(p: FormPunkt | undefined, enough: boolean): string {
  if (!p || !enough) return "Für Fitness und Form fehlen noch 4 Wochen Daten.";
  const z = formZustand(p);
  return z === "frisch" ? "Du bist frisch: die Ermüdung liegt unter deiner Fitness." : z === "ermuedet" ? "Du bist ermüdet: die letzte Woche war deutlich fordernder als dein Schnitt." : "Fitness und Ermüdung sind im Gleichgewicht.";
}

// ---------- Pulszonen-Trend je Woche

export type ZonenWoche = { montag: string; min: number[] }; // Minuten in Zone 1–5

export function zonenTrend(today: string, data: Data, wochen = 26): ZonenWoche[] {
  const m0 = addDays(mondayOf(today), -7 * (wochen - 1));
  const out: ZonenWoche[] = Array.from({ length: wochen }, (_, i) => ({ montag: addDays(m0, 7 * i), min: [0, 0, 0, 0, 0] }));
  for (const a of data.acts) {
    const d = (a.start_local ?? "").slice(0, 10);
    if (d < m0 || d > today || !Array.isArray(a.hr_zones)) continue;
    const w = out[Math.floor((new Date(d + "T12:00:00").getTime() - new Date(m0 + "T12:00:00").getTime()) / (7 * 86400000))];
    if (!w) continue;
    for (let z = 1; z <= 5; z++) w.min[z - 1] += Number(a.hr_zones[z]) || 0;
  }
  return out;
}

const anteilHart = (w: ZonenWoche[]) => {
  const all = w.reduce((s, x) => s + x.min.reduce((a, b) => a + b, 0), 0);
  const hart = w.reduce((s, x) => s + x.min[2] + x.min[3] + x.min[4], 0);
  return all > 0 ? hart / all : null;
};
export function zonenSatz(w: ZonenWoche[]): string {
  const jetzt = anteilHart(w.slice(-4));
  const davor = anteilHart(w.slice(-8, -4));
  if (jetzt === null) return "Für den Pulszonen-Trend fehlen noch Einheiten mit Pulszonen.";
  const t = `${Math.round(jetzt * 100)} % der Zeit in Zone 3 bis 5`;
  if (davor === null) return `In den letzten 4 Wochen ${t}.`;
  const diff = Math.round((jetzt - davor) * 100);
  return Math.abs(diff) < 5 ? `In den letzten 4 Wochen ${t}, wie in den 4 Wochen davor.` : `In den letzten 4 Wochen ${t}, ${diff > 0 ? "mehr" : "weniger"} als davor (${Math.round(davor * 100)} %).`;
}

// ---------- Nutzen je Einheit

export type Nutzen = "erholung" | "basis" | "tempo" | "sprint" | "gemischt";
export const NUTZEN_NAMEN: Record<Nutzen, string> = { erholung: "Erholung", basis: "Basis", tempo: "Tempo", sprint: "Sprint", gemischt: "Gemischt" };

// Nach Pulszonen: Sprint ab 15 % in Zone 5, Tempo ab 40 % in Zone 3–4, Erholung bei sehr lockerer kurzer Last, sonst Basis bei 60 % in Zone 0–2
export function nutzenOf(a: Pick<Activity, "hr_zones" | "training_load">): Nutzen | null {
  const z = a.hr_zones;
  if (!Array.isArray(z)) return null;
  const m = z.map((v) => Number(v) || 0);
  const sum = m.reduce((s, v) => s + v, 0);
  if (sum <= 0) return null;
  const s = (from: number, to: number) => m.slice(from, to + 1).reduce((x, y) => x + y, 0) / sum;
  if (s(5, 5) >= 0.15) return "sprint";
  if (s(3, 4) >= 0.4) return "tempo";
  if (s(0, 1) >= 0.9 && (a.training_load ?? 0) < 40) return "erholung";
  if (s(0, 2) >= 0.6) return "basis";
  return "gemischt";
}

// ---------- Jahresvergleich

export type MonatSumme = { monat: number; dieses: number; voriges: number }; // Monat 0–11 des Zeitraums, endet mit dem laufenden Monat

// Trainingslast je Monat: die letzten 12 Monate gegen die 12 davor. rows: Aktivitäten mit Datum und Last.
export function jahresvergleich(today: string, rows: { start_local: string | null; training_load: number | null }[]): { monate: MonatSumme[]; ersterTag: string | null } {
  const y = Number(today.slice(0, 4));
  const mo = Number(today.slice(5, 7)) - 1;
  const idx = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
  const end = y * 12 + mo;
  const monate: MonatSumme[] = Array.from({ length: 12 }, (_, i) => ({ monat: (end - 11 + i) % 12, dieses: 0, voriges: 0 }));
  let ersterTag: string | null = null;
  for (const r of rows) {
    const d = (r.start_local ?? "").slice(0, 10);
    if (!d || !(r.training_load ?? 0)) continue;
    if (!ersterTag || d < ersterTag) ersterTag = d;
    const k = idx(d);
    if (k > end || k < end - 23) continue;
    if (k >= end - 11) monate[k - (end - 11)].dieses += r.training_load ?? 0;
    else monate[k - (end - 23)].voriges += r.training_load ?? 0;
  }
  return { monate, ersterTag };
}

// ---------- Prognose, Haltewert, Verbesserungsziel

export const PROGNOSE_TAGE = 28;
export const ZIEL_ANSTIEG = 0.05; // etwa 5 % mehr Fitness in 4 Wochen

// Fitness ohne Training: die Kurve klingt mit dem 42-Tage-Mittel ab
export function prognoseOhneTraining(letzte: FormPunkt, tage = PROGNOSE_TAGE): { day: string; fitness: number }[] {
  return Array.from({ length: tage }, (_, i) => ({ day: addDays(letzte.day, i + 1), fitness: letzte.fitness * Math.exp(-(i + 1) / FITNESS_TAGE) }));
}

export type WochenZiel = {
  halten: number; // Wochenlast, die die Fitness hält (Garmin-Last wie in der Wochenlast)
  steigern: number; // Wochenlast für etwa 5 % mehr Fitness in 4 Wochen
  diese: number; // Wochenlast bisher
  stand: "erreicht" | "auf-kurs" | "offen";
};

// Fitness in Garmin-Last (wie die Wochenlast) mit gleitendem Mittel über 42 Tage
export function wochenZiel(today: string, perDay: Map<string, number>, diese: number): WochenZiel | null {
  const keys = [...perDay.keys()].sort();
  if (!keys.length || keys[0] > addDays(today, -27)) return null;
  const k = 1 - Math.exp(-1 / FITNESS_TAGE);
  let ctl = 0;
  for (let d = keys[0]; d <= addDays(today, -((new Date(today + "T12:00:00").getDay() + 6) % 7) - 1); d = addDays(d, 1)) ctl += ((perDay.get(d) ?? 0) - ctl) * k; // bis Sonntag der Vorwoche
  const e = Math.exp(-PROGNOSE_TAGE / FITNESS_TAGE);
  const tag = (ctl * (1 + ZIEL_ANSTIEG) - ctl * e) / (1 - e); // gleichbleibende Tageslast für das Ziel nach 4 Wochen
  const halten = Math.round(ctl * 7);
  const steigern = Math.round(tag * 7);
  const tageGelaufen = ((new Date(today + "T12:00:00").getDay() + 6) % 7) + 1;
  const stand = diese >= halten ? "erreicht" : diese >= (halten * tageGelaufen) / 7 * 0.8 ? "auf-kurs" : "offen";
  return { halten, steigern, diese, stand };
}
export const STAND_NAMEN = { erreicht: "Erreicht", "auf-kurs": "Auf Kurs", offen: "Noch offen" } as const;

// ---------- Empfehlungen zum Halten und Verbessern

export function empfehlungen(o: { ziel: "halten" | "steigern"; form: FormZustand | null; mangel: ("locker" | "intensiv" | "anaerob")[]; muede: boolean; schlaf: number | null }): string[] {
  const out: string[] = [];
  const schwach = o.schlaf !== null && o.schlaf < 65;
  if (o.muede || schwach) out.push(`${o.muede ? "HRV oder Ruhepuls liegen außerhalb deines Bereichs" : "Dein Schlaf war zuletzt kurz oder unruhig"}: heute eher locker, die Wochenlast holst du später nach.`);
  if (o.form === "ermuedet") out.push("Die letzte Woche war fordernd: plane 1–2 ruhige Tage ein, bevor du steigerst.");
  const ruhig = !o.muede && !schwach && o.form !== "ermuedet";
  if (o.mangel.includes("locker")) out.push("Mehr lockere Einheiten (Pulszone 1–2) halten die Basis und kosten wenig Erholung.");
  if (o.mangel.includes("intensiv") && (o.ziel === "steigern" || ruhig)) out.push("Eine Einheit mit höherem Puls (Zone 3–4) pro Woche fehlt zuletzt.");
  if (o.mangel.includes("anaerob") && o.ziel === "steigern" && ruhig) out.push("Kurze harte Abschnitte (Zone 5) nur, wenn du erholt bist, und sparsam.");
  if (ruhig && o.form === "frisch") out.push(o.ziel === "steigern" ? "Du bist frisch: Platz für eine zusätzliche Einheit." : "Du bist frisch: eine lockere Einheit mehr hält die Fitness.");
  if (o.ziel === "steigern") out.push("Steigere die Wochenlast in kleinen Schritten, etwa 5–10 % pro Woche.");
  else out.push("Verteile die Last auf 3–4 Einheiten, statt sie an einem Tag zu sammeln.");
  return out.slice(0, 4);
}
