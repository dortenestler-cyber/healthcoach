// Getränke (Tabelle drink_log, Migration 20261203090000_getraenke): Uhr und App tragen einzeln mit Uhrzeit ein.
// Wasser in Litern, Kaffee und Tee in Tassen, Alkohol in Gläsern. Die Haken „Koffein nach 14 Uhr“ und „Alkohol“
// setzt die Datenbank aus dem Log. Wasserziel: Standard 2 L, an Trainingstagen 2,5 L (Einstellungen).

export type DrinkKind = "wasser" | "kaffee" | "tee" | "alkohol";
export type DrinkRow = { id: string; at: string; day: string; kind: DrinkKind; amount: number; source: "app" | "uhr" };

export const DRINK_LABEL: Record<DrinkKind, string> = { wasser: "Wasser", kaffee: "Kaffee", tee: "Tee", alkohol: "Alkohol" };

// Schnelleinträge in der App: Art, Menge, Beschriftung
export const DRINK_QUICK: { kind: DrinkKind; amount: number; label: string }[] = [
  { kind: "wasser", amount: 0.25, label: "Wasser 0,25 L" },
  { kind: "wasser", amount: 0.5, label: "Wasser 0,5 L" },
  { kind: "wasser", amount: 1, label: "Wasser 1 L" },
  { kind: "kaffee", amount: 1, label: "Kaffee" },
  { kind: "tee", amount: 1, label: "Tee" },
  { kind: "alkohol", amount: 1, label: "Alkohol" },
];

// Schnelltasten (Getränke-Tab und Heute): Glas, Flasche, Kaffee
export const DRINK_PRESETS: { kind: DrinkKind; amount: number; label: string; sub: string }[] = [
  { kind: "wasser", amount: 0.25, label: "Glas", sub: "250 ml" },
  { kind: "wasser", amount: 0.5, label: "Flasche", sub: "500 ml" },
  { kind: "kaffee", amount: 1, label: "Kaffee", sub: "200 ml" },
];

export const DEFAULT_WATER_GOAL = 2;
export const DEFAULT_WATER_GOAL_TRAINING = 2.5;

export const fmtAmount = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");

export function amountText(kind: DrinkKind, amount: number): string {
  if (kind === "wasser") return `${fmtAmount(amount)} L`;
  if (kind === "alkohol") return `${fmtAmount(amount)} ${amount === 1 ? "Glas" : "Gläser"}`;
  return `${fmtAmount(amount)} ${amount === 1 ? "Tasse" : "Tassen"}`;
}

export const timeOf = (at: string) => new Date(at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

// Kaffee ab 14:00 zählt als „nach 14 Uhr“ (wie in der Datenbank)
export const isLate = (r: DrinkRow) => r.kind === "kaffee" && new Date(r.at).getHours() >= 14;

export function totals(rows: DrinkRow[]) {
  const sum = (k: DrinkKind) => Math.round(rows.filter((r) => r.kind === k).reduce((a, r) => a + Number(r.amount), 0) * 100) / 100;
  return { wasser: sum("wasser"), kaffee: sum("kaffee"), tee: sum("tee"), alkohol: sum("alkohol") };
}

// Anrechnung aufs Tagesziel: eine Tasse oder ein Glas zählt als 0,2 L Flüssigkeit, davon der Anteil je Getränk.
// Die Faktoren sind Schätzungen ohne Quelle und in den Einstellungen änderbar (settings.data.drinkFactors, 0 bis 1).
export const CUP_L = 0.2;
export type DrinkFactors = { kaffee: number; tee: number; alkohol: number };
export const DEFAULT_FACTORS: DrinkFactors = { kaffee: 0.8, tee: 0.9, alkohol: 0 };

export function factorsFrom(settings: Record<string, unknown>): DrinkFactors {
  const f = (settings.drinkFactors ?? {}) as Record<string, unknown>;
  const pick = (k: keyof DrinkFactors) => (typeof f[k] === "number" && (f[k] as number) >= 0 && (f[k] as number) <= 1 ? (f[k] as number) : DEFAULT_FACTORS[k]);
  return { kaffee: pick("kaffee"), tee: pick("tee"), alkohol: pick("alkohol") };
}

// Angerechnete Flüssigkeit in Litern
export function fluidOf(t: ReturnType<typeof totals>, f: DrinkFactors): number {
  return Math.round((t.wasser + CUP_L * (t.kaffee * f.kaffee + t.tee * f.tee + t.alkohol * f.alkohol)) * 100) / 100;
}

// Koffein je Tasse in mg: Schätzungen ohne Quelle, in den Einstellungen änderbar (settings.data.koffein). Tagesgrenze 400 mg (EFSA für Erwachsene).
export type Koffein = { kaffee: number; tee: number };
export const DEFAULT_KOFFEIN: Koffein = { kaffee: 80, tee: 30 };
export const KOFFEIN_GRENZE = 400;

export function koffeinFrom(settings: Record<string, unknown>): Koffein {
  const k = (settings.koffein ?? {}) as Record<string, unknown>;
  const pick = (x: keyof Koffein) => (typeof k[x] === "number" && (k[x] as number) >= 0 && (k[x] as number) <= 300 ? (k[x] as number) : DEFAULT_KOFFEIN[x]);
  return { kaffee: pick("kaffee"), tee: pick("tee") };
}

export const koffeinMg = (t: ReturnType<typeof totals>, k: Koffein) => Math.round(t.kaffee * k.kaffee + t.tee * k.tee);

// Hitze: Zuschlag auf das Ziel ab einer Temperatur (settings.data.hitze), nur wenn das Wetter da ist
export type Hitze = { an: boolean; ab: number; plus: number };
export const DEFAULT_HITZE: Hitze = { an: true, ab: 28, plus: 0.3 };

export function hitzeFrom(settings: Record<string, unknown>): Hitze {
  const h = (settings.hitze ?? {}) as Record<string, unknown>;
  return {
    an: h.an !== false,
    ab: typeof h.ab === "number" && h.ab >= 15 && h.ab <= 40 ? h.ab : DEFAULT_HITZE.ab,
    plus: typeof h.plus === "number" && h.plus >= 0 && h.plus <= 2 ? h.plus : DEFAULT_HITZE.plus,
  };
}

export type QuickKey = { kind: DrinkKind; amount: number; label: string; sub: string };

const keyOf = (kind: DrinkKind, amount: number): QuickKey => {
  const p = DRINK_PRESETS.find((x) => x.kind === kind && x.amount === amount);
  if (p) return p;
  return kind === "wasser"
    ? { kind, amount, label: "Wasser", sub: `${Math.round(amount * 1000)} ml` }
    : { kind, amount, label: DRINK_LABEL[kind], sub: amountText(kind, amount) };
};

// Schnelltasten nach Gewohnheit: „Nochmal“ (letzter Eintrag), dann die häufigsten Kombinationen der letzten 30 Tage, aufgefüllt mit Glas, Flasche, Kaffee.
export function quickKeys(rows: { at: string; kind: DrinkKind; amount: number }[]): QuickKey[] {
  const out: QuickKey[] = [];
  const has = (k: QuickKey) => out.some((o) => o.kind === k.kind && o.amount === k.amount);
  const last = [...rows].sort((a, b) => b.at.localeCompare(a.at))[0];
  if (last) out.push({ ...keyOf(last.kind, Number(last.amount)), label: `Nochmal ${DRINK_LABEL[last.kind]}` });
  const count = new Map<string, number>();
  for (const r of rows) count.set(`${r.kind}|${Number(r.amount)}`, (count.get(`${r.kind}|${Number(r.amount)}`) ?? 0) + 1);
  const top = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k.split("|"));
  for (const [kind, amount] of top) {
    if (out.length >= 3) break;
    const k = keyOf(kind as DrinkKind, Number(amount));
    if (!has(k)) out.push(k);
  }
  for (const p of DRINK_PRESETS) if (out.length < 3 && !has(p)) out.push(p);
  return out.slice(0, 3);
}
