// Coach-Bewertung einer Einheit für die Mitteilung nach dem Training. Reine Rechnung ohne KI und ohne Importe.
// Gleiche Regeln wie lib/formAuswertung.ts (Fitness 42 Tage, Ermüdung 7 Tage, Form-Stufen, Nutzen je Einheit nach Pulszonen).
// Ändert sich dort eine Grenze, hier mitändern (Zeitkonstanten, RATIO_LO/HI, nutzenOf).

export const FITNESS_TAGE = 42;
export const ERMUEDUNG_TAGE = 7;
export const RATIO_LO = 0.8; // wie lib/trainingLoad.ts
export const RATIO_HI = 1.3;

export type Nutzen = "erholung" | "basis" | "tempo" | "sprint" | "gemischt";
export const NUTZEN_NAMEN: Record<Nutzen, string> = { erholung: "Erholung", basis: "Basis", tempo: "Tempo", sprint: "Sprint", gemischt: "Gemischt" };

// Sprint ab 15 % in Zone 5, Tempo ab 40 % in Zone 3–4, Erholung bei sehr lockerer kurzer Last, sonst Basis ab 60 % in Zone 0–2
export function nutzenOf(zones: unknown, load: number | null): Nutzen | null {
  if (!Array.isArray(zones)) return null;
  const m = zones.map((v) => Number(v) || 0);
  const sum = m.reduce((s, v) => s + v, 0);
  if (sum <= 0) return null;
  const s = (from: number, to: number) => m.slice(from, to + 1).reduce((x, y) => x + y, 0) / sum;
  if (s(5, 5) >= 0.15) return "sprint";
  if (s(3, 4) >= 0.4) return "tempo";
  if (s(0, 1) >= 0.9 && (load ?? 0) < 40) return "erholung";
  if (s(0, 2) >= 0.6) return "basis";
  return "gemischt";
}

// Zone mit den meisten Minuten (1–5) und ihr Anteil
export function mainZone(zones: unknown): { zone: number; share: number } | null {
  if (!Array.isArray(zones)) return null;
  const m = zones.map((v) => Number(v) || 0);
  const sum = m.reduce((s, v) => s + v, 0);
  if (sum <= 0) return null;
  let best = 1;
  for (let z = 1; z <= 5; z++) if ((m[z] ?? 0) > (m[best] ?? 0)) best = z;
  return { zone: best, share: (m[best] ?? 0) / sum };
}

const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

// Fitness und Ermüdung am Ende von `day` aus den Tageswerten (Belastung in %, ruhige Skala)
export function fitnessAt(perDay: Map<string, number>, day: string): { fitness: number; ermuedung: number } {
  const days = [...perDay.keys()].sort();
  if (!days.length) return { fitness: 0, ermuedung: 0 };
  let ctl = 0;
  let atl = 0;
  const ka = 1 - Math.exp(-1 / FITNESS_TAGE);
  const kb = 1 - Math.exp(-1 / ERMUEDUNG_TAGE);
  for (let d = days[0]; d <= day; d = addDays(d, 1)) {
    const v = perDay.get(d) ?? 0;
    ctl += (v - ctl) * ka;
    atl += (v - atl) * kb;
  }
  return { fitness: ctl, ermuedung: atl };
}

export type Form = "frisch" | "ausgeglichen" | "ermuedet";
export const FORM_NAMEN: Record<Form, string> = { frisch: "frisch", ausgeglichen: "ausgeglichen", ermuedet: "ermüdet" };
export function formOf(p: { fitness: number; ermuedung: number }): Form {
  const r = p.fitness > 0 ? p.ermuedung / p.fitness : 1;
  return r < RATIO_LO ? "frisch" : r > RATIO_HI ? "ermuedet" : "ausgeglichen";
}

const NUTZEN_SATZ: Record<Nutzen, string> = {
  erholung: "Leichte Einheit, gut für die Erholung.",
  basis: "Stärkt deine Grundlage.",
  tempo: "Ein guter Reiz für deine Ausdauer.",
  sprint: "Kurzer harter Reiz, danach darf es ruhig sein.",
  gemischt: "Ein abwechslungsreicher Reiz.",
};

// Bewertung: Zeilen für die Mitteilung. `with`/`without`: Tageswerte (%) mit und ohne diese Einheit.
// Mindestens 4 Wochen Verlauf für Fitness und Form, sonst bleibt die Zeile weg.
export function bewertung(o: { day: string; zones: unknown; load: number | null; withUnit: Map<string, number>; withoutUnit: Map<string, number> }): string[] {
  const lines: string[] = [];
  let ruhig = false;
  const zone = mainZone(o.zones);
  const nutzen = nutzenOf(o.zones, o.load);
  if (zone && nutzen) lines.push(`Meist Zone ${zone.zone} (${Math.round(zone.share * 100)} %) · Nutzen: ${NUTZEN_NAMEN[nutzen]}`);
  if (o.withUnit.size >= 28) {
    const a = fitnessAt(o.withUnit, o.day);
    const b = fitnessAt(o.withoutUnit, o.day);
    const diff = a.fitness - b.fitness;
    const fit = Math.round(a.fitness);
    const before = Math.round(b.fitness);
    const fitText = diff >= 0.5 && before !== fit ? `Fitness ${before} → ${fit}` : `Fitness ${fit}`;
    lines.push(`${fitText} · Form ${FORM_NAMEN[formOf(a)]}`);
    if (formOf(a) === "ermuedet") ruhig = true;
  }
  if (nutzen) lines.push(ruhig ? `${NUTZEN_SATZ[nutzen]} Morgen darf es ruhig sein.` : NUTZEN_SATZ[nutzen]);
  return lines;
}
