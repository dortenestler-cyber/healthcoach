// Vorausschau für den Kalender (Konzept kalender-neu): „Als Nächstes“ und Hinweise bei der Planung.
// Reine Rechnung ohne Datenbank. Hinweise gibt es nur bei einem Treffer, keine Sperre.
import { cycleLengths, cycleToday, groupOf, nextPeriodWindow, nextStartEstimate, projectedPhase } from "@/lib/cycle";
import { healthEffect, type Session, type Sport } from "@/lib/training";
import type { Illness, Injury } from "@/lib/health";
import type { Diary } from "@/lib/insights";
import type { Termin } from "@/lib/kalenderTermine";
import { SPORTS } from "@/lib/training";

export type Hinweis = { day: string; text: string };
export type Naechstes = { key: string; day: string; titel: string; zeile: string; art: "zyklus" | "training" | "hinweis" | "termin" };

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const diff = (a: string, b: string) => Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);
const WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const MON = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
export const kurzTag = (iso: string) => `${WT[new Date(iso + "T12:00:00").getDay()]} ${Number(iso.slice(8))}.`;
export const kurzDatum = (iso: string) => `${Number(iso.slice(8))}. ${MON[Number(iso.slice(5, 7)) - 1]}`;

const hart = (s: Sport) => s === "kettlebell" || s === "ausdauer" || s === "klettern";

// Eigene Daten: lag die HRV in den Periodentagen bisher niedriger? Nur ab drei Zyklen und fünf Tagen mit Wert.
export function periodeSenktErholung(diary: Diary[], hrv: { day: string; value: number | null }[], bis: string): boolean {
  if (cycleLengths(diary, bis).length < 3) return false;
  const mens: number[] = [];
  const rest: number[] = [];
  for (const v of hrv) {
    if (v.value === null) continue;
    (groupOf(cycleToday(v.day, diary).phase) === "menstruation" ? mens : rest).push(v.value);
  }
  if (mens.length < 5 || rest.length < 14) return false;
  const m = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return m(mens) < m(rest) * 0.92;
}

export function kalenderHinweise(o: {
  today: string;
  sessions: Session[]; // geplante Einheiten, alle Status
  diary: Diary[];
  illness: Illness | null;
  injuries: Injury[];
  erholung?: Record<string, string>; // Tag → Text „Quads in 20 h erholt“ (aus lib/erholungPlan)
  periodeEigen?: boolean; // periodeSenktErholung
}): Hinweis[] {
  const out: Hinweis[] = [];
  const offen = o.sessions.filter((s) => s.status === "geplant" && s.day >= o.today).sort((a, b) => a.day.localeCompare(b.day));
  const tage = [...new Set(offen.map((s) => s.day))];
  for (const day of tage) {
    const hier = offen.filter((s) => s.day === day);
    for (const s of hier) {
      const h = healthEffect(s.sport, day, o.illness, o.injuries);
      if (h) {
        out.push({ day, text: `${SPORTS[s.sport].label}: ${h.text}` });
        break;
      }
    }
    if (o.erholung?.[day]) out.push({ day, text: o.erholung[day] });
    const gestern = addDays(day, -1);
    if (offen.some((s) => s.day === gestern && s.sport === "kettlebell") && hier.some((s) => s.sport === "kettlebell"))
      out.push({ day, text: "Kraft zwei Tage hintereinander" });
    if (o.periodeEigen && hier.some((s) => hart(s.sport))) {
      const p = projectedPhase(day, o.today, o.diary).phase;
      if (p === "menstruation") out.push({ day, text: "Erwartete Periodentage: deine HRV war da bisher niedriger, eine leichtere Einheit passt eher" });
    }
  }
  return out.sort((a, b) => a.day.localeCompare(b.day));
}

export function naechstes(o: { today: string; sessions: Session[]; diary: Diary[]; hinweise: Hinweis[]; termine: Termin[]; max?: number }): Naechstes[] {
  const items: Naechstes[] = [];
  const { today } = o;
  const c = cycleToday(today, o.diary);
  // Eisprung-Fenster (geschätzt), nur wenn es noch bevorsteht und innerhalb von 14 Tagen liegt
  if (c.cycleDay !== null && c.ovDay !== null) {
    const ov = addDays(today, c.ovDay - c.cycleDay);
    if (ov > today && diff(today, ov) <= 14) items.push({ key: "ov", day: ov, titel: "Eisprung-Fenster", zeile: "geschätzt", art: "zyklus" });
  }
  // Periode erwartet
  const w = nextPeriodWindow(o.diary, today);
  const est = nextStartEstimate(today, o.diary);
  if (w && w.latest >= today) {
    const a = w.earliest > today ? w.earliest : addDays(today, 1);
    items.push({ key: "periode", day: a, titel: "Periode erwartet", zeile: a === w.latest ? "geschätzt" : `geschätzt, bis ${kurzDatum(w.latest)}`, art: "zyklus" });
  } else if (est) {
    items.push({ key: "periode", day: est, titel: "Periode erwartet", zeile: "grobe Schätzung", art: "zyklus" });
  }
  for (const s of o.sessions.filter((x) => x.status === "geplant" && x.day >= today).sort((a, b) => (a.day + (a.time ?? "")).localeCompare(b.day + (b.time ?? ""))).slice(0, 2)) {
    items.push({ key: "s" + s.id, day: s.day, titel: s.sport_label || SPORTS[s.sport].label, zeile: [s.time ? s.time.slice(0, 5) + " Uhr" : null, "geplant"].filter(Boolean).join(" · "), art: "training" });
  }
  for (const h of o.hinweise.slice(0, 2)) items.push({ key: "h" + h.day + h.text, day: h.day, titel: h.text, zeile: "Hinweis zur Planung", art: "hinweis" });
  for (const t of o.termine.filter((x) => x.day >= today).slice(0, 2)) items.push({ key: "t" + t.id, day: t.day, titel: t.titel, zeile: t.time ? t.time + " Uhr" : "ganztägig", art: "termin" });
  return items.sort((a, b) => a.day.localeCompare(b.day) || a.art.localeCompare(b.art)).slice(0, o.max ?? 5);
}
