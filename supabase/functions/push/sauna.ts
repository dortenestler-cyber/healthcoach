// Samstags-Hinweis zur Sauna (freigegeben 29.11.). Ohne KI: Zyklusphase und HRV aus watch/today.ts.
// Kein Hinweis zur Schwangerschaft (Entscheidung der Nutzerin).

import { today } from "../watch/today.ts";
import type { Hinweis } from "./hinweise.ts";

// deno-lint-ignore no-explicit-any
type Any = any;
type Msg = { title: string; body: string; url: string };

const PHASE_TIP: Record<string, string> = {
  MENS: "Menstruation: lieber kürzer und milder, Wärme kann Krämpfe lösen.",
  FOLL: "Follikelphase: ganz normal, wie du es magst.",
  EISP: "Um den Eisprung ist die Körpertemperatur etwas höher: kürzere Gänge, mehr Abkühlen.",
  LUT1: "Lutealphase: die Körpertemperatur ist höher, also kürzere Gänge und mehr Abkühlen.",
  LUT2: "Späte Lutealphase: die Körpertemperatur ist höher, also kürzere Gänge und mehr Abkühlen.",
};

export const isSaturday = (day: string) => new Date(day + "T12:00:00Z").getUTCDay() === 6;

export async function saunaHinweis(sb: Any, uid: string, day: string): Promise<{ full: Msg; quiet: Msg; hinweis: Hinweis }> {
  const t = await today(sb, uid, day);
  const url = "/tagebuch";
  const quiet = { title: "Sauna heute?", body: "Ein ruhiger Hinweis für deinen Saunatag.", url };
  const hin = (text: string): Hinweis => ({ schluessel: `sauna:${day}`, art: "sauna", bereich: "heute", wichtigkeit: 5, titel: "Sauna heute?", text, ursache: { link: { href: url, label: "Zum Tagebuch" } }, stunden: 10 });
  if (t.illness || t.infection) {
    const text = "Dein Körper arbeitet gerade an etwas. Heute besser keine Sauna, ruhig erholen.";
    return { full: { title: "Sauna heute?", body: text, url }, quiet, hinweis: hin(text) };
  }
  const hrvLow = ((t.factors ?? []) as { k: string; e: number }[]).some((f) => f.k === "HRV" && f.e < 0);
  const water = Math.round(((t.drinks?.goal as number) ?? 2) * 10) / 10;
  const lines = [
    "Der Puls steigt wie bei leichter Belastung, danach kommt die Entspannung und die Durchblutung wird besser.",
    `1 bis 2 Gläser Wasser davor und danach, das passt zu deinem Tagesziel von ${water.toLocaleString("de-DE")} Litern.`,
    t.phase ? PHASE_TIP[t.phase] : null,
    hrvLow ? "Deine HRV ist heute unter deinem Bereich: lieber kurz und in Ruhe." : null,
  ].filter((x): x is string => !!x);
  return { full: { title: "Sauna heute?", body: lines.join("\n"), url }, quiet, hinweis: hin(lines.join("\n")) };
}
