// Journal (Konzept journal-bevel): Gruppen, Antworten Ja/Nein/offen und Tagesstand der Wochenleiste.
// Antworten liegen in diary_entries.habit_answers (true = Ja, false = ausdrückliches Nein, fehlt = offen),
// die Ja-Liste bleibt zusätzlich in diary_entries.influences.

export type Antwort = true | false | undefined;
export type Antworten = Record<string, boolean>;
export type Gruppe = "morgens" | "tagsueber" | "abends" | "koerper";

export const GRUPPEN: { key: Gruppe; label: string }[] = [
  { key: "morgens", label: "Morgens" },
  { key: "tagsueber", label: "Tagsüber" },
  { key: "abends", label: "Abends" },
  { key: "koerper", label: "Körper" },
];

// Fragen, die keine Gewohnheit sind: nur in habit_answers, nie in influences
export const FRAGEN_OHNE_GEWOHNHEIT = ["krank", "pms"];

const GRUPPE_VON: Record<string, Gruppe> = { sauna: "abends" };
export const gruppeVon = (key: string): Gruppe => GRUPPE_VON[key] ?? "tagsueber";

// Alkohol ist eine Zahl-Zeile (Getränke), alle übrigen Gewohnheiten sind Dreifach-Schalter
export const ZAHL_GEWOHNHEITEN = ["alkohol"];

export function antwortenAus(answers: Antworten | null | undefined, influences: string[] | null | undefined): Antworten {
  const a: Antworten = { ...(answers ?? {}) };
  for (const k of influences ?? []) a[k] = true;
  return a;
}

export const influencesAus = (a: Antworten): string[] => Object.keys(a).filter((k) => a[k] === true && !FRAGEN_OHNE_GEWOHNHEIT.includes(k));

// Tagesstand für die Wochenleiste: alle gestellten Fragen beantwortet = voll, mindestens eine = teils
export function tagesStand(a: Antworten, fragen: string[], extra = false): "voll" | "teils" | "leer" {
  const n = fragen.filter((k) => a[k] !== undefined).length;
  if (fragen.length > 0 && n === fragen.length) return "voll";
  return n > 0 || extra ? "teils" : "leer";
}
