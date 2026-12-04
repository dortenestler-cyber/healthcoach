// Muskelbelastung und geschätzte Erholung aus dem Krafttraining-Log (Konzept krafttraining-logging-neu).
// Reine Schätzung aus Sätzen, Gewicht-unabhängig: zählt wirksame Arbeitssätze je Muskelgruppe. Keine Messung, nichts wird gespeichert.
import { GERAET_LABEL, MUSKELN } from "@/lib/uebungenKatalog";

export type SatzM = { exercise: string; reps: number; rpe: number | null };
export type EinheitM = { ende: string; saetze: SatzM[] };
export type MuskelRef = { name: string; geraet: string; muskeln: string[] };

// Muskeln, die auf der Körperkarte erscheinen (Rest steht nur in der Liste)
export const KARTE_VORNE = ["brust", "schultern", "bizeps", "rumpf", "quads", "waden"] as const;
export const KARTE_HINTEN = ["nacken", "ruecken", "trizeps", "gesaess", "beinbeuger", "waden"] as const;
export const LISTE_REIHE = ["quads", "beinbeuger", "gesaess", "waden", "rumpf", "brust", "ruecken", "schultern", "bizeps", "trizeps", "nacken", "unterarme"];
const GANZ = ["quads", "gesaess", "ruecken", "schultern", "rumpf"];

const nameOhneGeraet = (voll: string) => {
  const m = voll.match(/^(.*) \((Körpergewicht|Kurzhantel|Langhantel|Kettlebell|Maschine|Sonstiges)\)$/);
  return m ? { name: m[1], geraet: m[2] } : { name: voll, geraet: null as string | null };
};

export function muskelnVon(exercise: string, liste: MuskelRef[]): string[] {
  const { name, geraet } = nameOhneGeraet(exercise);
  const treffer = liste.filter((u) => u.name.toLowerCase() === name.toLowerCase());
  const u = treffer.find((t) => geraet && (GERAET_LABEL[t.geraet] ?? t.geraet) === geraet) ?? treffer[0];
  return u?.muskeln ?? [];
}

// Gerät einer Übung (Schlüssel wie im Katalog) oder null, wenn unbekannt
export function geraetVon(exercise: string, liste: MuskelRef[]): string | null {
  const { name, geraet } = nameOhneGeraet(exercise);
  const treffer = liste.filter((u) => u.name.toLowerCase() === name.toLowerCase());
  const u = treffer.find((t) => geraet && (GERAET_LABEL[t.geraet] ?? t.geraet) === geraet) ?? treffer[0];
  return u?.geraet ?? null;
}

// Wirksame Sätze je Muskel: Hauptmuskel (erster Eintrag) zählt voll, weitere halb. Anstrengung 5 bis 10 gewichtet 0,6 bis 1,1.
export function wirksameSaetze(saetze: SatzM[], liste: MuskelRef[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of saetze) {
    const w = s.rpe ? Math.min(1.1, Math.max(0.6, 0.6 + (s.rpe - 5) * 0.1)) : 1;
    const ms = muskelnVon(s.exercise, liste);
    ms.forEach((m, i) => {
      const f = i === 0 ? 1 : 0.5;
      const ziele = m === "ganz" ? GANZ : [m];
      for (const z of ziele) out[z] = (out[z] ?? 0) + w * f * (m === "ganz" ? 0.3 : 1);
    });
  }
  return out;
}

// Stufe 0 bis 1: 8 wirksame Sätze in einer Einheit gelten als voll beansprucht
export const stufe = (eff: number, voll = 8) => Math.min(1, eff / voll);

// Erholung je Muskel: 24 bis 72 Stunden nach Ende der Einheit, je nach Belastung (grobe Faustwerte, keine Messung).
// Bei schlechter Erholung heute (Faktor > 1) länger.
export function erholung(einheiten: EinheitM[], liste: MuskelRef[], jetzt: number, faktor = 1): Record<string, number> {
  const rest: Record<string, number> = {};
  for (const e of einheiten) {
    const eff = wirksameSaetze(e.saetze, liste);
    const ende = new Date(e.ende).getTime();
    for (const m in eff) {
      if (eff[m] < 1) continue;
      const stunden = (24 + stufe(eff[m]) * 48) * faktor;
      const noch = (ende + stunden * 3600_000 - jetzt) / 3600_000;
      if (noch > (rest[m] ?? 0)) rest[m] = noch;
    }
  }
  return rest;
}

export const stundenText = (h: number) => (h <= 0.5 ? "bereit" : h < 1 ? "in unter 1 h" : h < 48 ? `in ${Math.round(h)} h` : `in ${Math.round(h / 24)} Tagen`);
export const muskelName = (k: string) => MUSKELN[k] ?? k;

// Zeilen für die Karte: nur beanspruchte Muskeln, stärkste zuerst
export function zeilenAus(stufen: Record<string, number>, text: (k: string) => string) {
  return Object.keys(stufen)
    .filter((k) => stufen[k] > 0.05)
    .sort((a, b) => stufen[b] - stufen[a])
    .map((k) => ({ key: k, stufe: stufen[k], text: text(k) }));
}
