// Coach-Hinweise speichern (Konzept 1.12.): Jeder Hinweis, der als Mitteilung rausgeht, steht zusätzlich in der Tabelle
// coach_hinweise. Die App zeigt ihn als Karte auf Heute und, bei Gesundheitsthemen, oben in Gesundheit.
// Fehlt die Tabelle noch (Migration 20261205090000 nicht ausgeführt), geht die Mitteilung wie bisher raus.

import { today } from "../watch/today.ts";

// deno-lint-ignore no-explicit-any
type Any = any;
type Msg = { title: string; body: string; url: string };

export type Ursache = {
  wert?: string; // betroffener Wert, z. B. "Ruhepuls 64"
  ueblich?: string; // dein üblicher Bereich, z. B. "sonst 56"
  kurve?: { label: string; werte: number[] }; // letzte Tage
  empfehlung?: string;
  warnung?: string; // Verweis auf ärztliche Abklärung
  link?: { href: string; label: string };
};

export type Hinweis = {
  schluessel: string; // eindeutig je Hinweis und Tag, z. B. sauna:2026-12-05
  art: "training" | "sauna" | "abend" | "koffein" | "infekt" | "warnung" | "periode";
  bereich: "heute" | "gesundheit"; // gesundheit = auch in Gesundheit
  wichtigkeit: number; // 1 = am wichtigsten
  titel: string;
  text: string;
  ursache?: Ursache;
  stunden: number; // so lange gilt der Hinweis
};

// Legt den Hinweis an (oder findet den vorhandenen). { id, neu } oder null, wenn die Tabelle fehlt.
export async function speichern(sb: Any, uid: string, h: Hinweis): Promise<{ id: string; neu: boolean } | null> {
  const row = {
    user_id: uid,
    schluessel: h.schluessel,
    art: h.art,
    bereich: h.bereich,
    wichtigkeit: h.wichtigkeit,
    titel: h.titel,
    text: h.text,
    ursache: h.ursache ?? null,
    gueltig_bis: new Date(Date.now() + h.stunden * 3600e3).toISOString(),
  };
  const { data, error } = await sb.from("coach_hinweise").upsert(row, { onConflict: "user_id,schluessel", ignoreDuplicates: true }).select("id");
  if (error) return null;
  if (data?.length) return { id: String(data[0].id), neu: true };
  const { data: old } = await sb.from("coach_hinweise").select("id").eq("user_id", uid).eq("schluessel", h.schluessel).maybeSingle();
  return old ? { id: String(old.id), neu: false } : null;
}

// Tippen auf die Mitteilung öffnet die Karte: Heute oder Gesundheit mit der Nummer des Hinweises
export const hinweisUrl = (h: Hinweis, id: string) => `${h.bereich === "gesundheit" ? "/gesundheit" : "/"}?hinweis=${id}`;

// Speichert und gibt die Mitteilungen mit neuer Adresse zurück
export async function mitHinweis(sb: Any, uid: string, full: Msg, quiet: Msg, h: Hinweis): Promise<{ full: Msg; quiet: Msg; neu: boolean }> {
  const s = await speichern(sb, uid, h);
  if (!s) return { full, quiet, neu: true };
  const url = hinweisUrl(h, s.id);
  return { full: { ...full, url }, quiet: { ...quiet, url }, neu: s.neu };
}

// ---------- Koffein ----------

export async function koffeinHinweis(sb: Any, uid: string, day: string, time: (at: string) => string): Promise<Hinweis | null> {
  const { data, error } = await sb.from("drink_log").select("at").eq("user_id", uid).eq("day", day).eq("kind", "kaffee").order("at");
  if (error) return null;
  const late = ((data ?? []) as Any[]).map((d) => time(String(d.at))).filter((t) => t >= "14:00");
  if (!late.length) return null;
  const last = late[late.length - 1];
  return {
    schluessel: `koffein:${day}`,
    art: "koffein",
    bereich: "gesundheit",
    wichtigkeit: 2,
    titel: "Kaffee nach 14 Uhr",
    text: `Heute ${late.length > 1 ? `${late.length} Kaffee` : "Kaffee"} nach 14 Uhr (zuletzt ${last}). Koffein bleibt viele Stunden im Körper und kann das Einschlafen verzögern. Heute lieber keinen weiteren.`,
    ursache: {
      wert: `Kaffee um ${last} Uhr`,
      ueblich: "bis 14 Uhr",
      empfehlung: "Ab jetzt Wasser oder Tee ohne Koffein, am Abend früher zur Ruhe kommen.",
      link: { href: "/wert/gewohnheit-koffein_nach_14", label: "Gewohnheit ansehen" },
    },
    stunden: 12,
  };
}

// ---------- Infektverdacht ----------

const median = (a: number[]) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  return b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2;
};

export async function infektHinweis(sb: Any, uid: string, day: string): Promise<Hinweis | null> {
  const t = await today(sb, uid, day);
  if (!t.infection) return null;
  const back = new Date(Date.parse(day + "T12:00:00Z") - 28 * 864e5).toISOString().slice(0, 10);
  const { data } = await sb.from("garmin_daily").select("day, resting_hr, hrv_last_night").eq("user_id", uid).gte("day", back).lte("day", day).order("day");
  const rows = (data ?? []) as Any[];
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const rest = rows.map((r) => num(r.resting_hr)).filter((x): x is number => x !== null);
  const hrv = rows.map((r) => num(r.hrv_last_night)).filter((x): x is number => x !== null);
  const mRest = median(rest);
  const mHrv = median(hrv);
  const wert = [t.rhr !== null ? `Ruhepuls ${t.rhr}` : null, t.hrv !== null ? `HRV ${t.hrv} ms` : null].filter(Boolean).join(" · ");
  const ueblich = [mRest !== null ? `Ruhepuls sonst ${Math.round(mRest)}` : null, mHrv !== null ? `HRV sonst ${Math.round(mHrv)} ms` : null].filter(Boolean).join(" · ");
  return {
    schluessel: `infekt:${day}`,
    art: "infekt",
    bereich: "gesundheit",
    wichtigkeit: 1,
    titel: "Dein Körper arbeitet an etwas",
    text: `${wert || "Deine Werte"} liegen heute außerhalb deines üblichen Bereichs, wie oft bei einem beginnenden Infekt. Heute ruhig angehen.`,
    ursache: {
      wert: wert || undefined,
      ueblich: ueblich || undefined,
      kurve: rest.length >= 3 ? { label: "Ruhepuls", werte: rest.slice(-7) } : undefined,
      empfehlung: "Hartes Training auslassen, genug trinken, früh schlafen. Fühlst du dich krank, trag es unter Krank & verletzt ein.",
      warnung: "Bitte ärztlich abklären: Fieber über mehrere Tage, Atemnot oder Brustschmerz.",
      link: { href: "/gesundheit?t=krank", label: "Krank eintragen" },
    },
    stunden: 72,
  };
}

// ---------- Warnungen (Garmin) und verschobene Periode

const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);

// Garmin-Schlüssel läuft ab: Hinweis bei 7, 3 und 1 Tag Rest, dann am Tag des Ablaufs. Je Stufe nur einmal (Schlüssel enthält das Ablaufdatum).
export function schluesselHinweis(day: string): Hinweis | null {
  const expires = Deno.env.get("GARMIN_API_KEY_EXPIRES");
  if (!expires || !/^\d{4}-\d{2}-\d{2}$/.test(expires)) return null;
  const rest = daysBetween(day, expires);
  if (rest > 7) return null;
  const stufe = rest <= 0 ? "abgelaufen" : rest <= 1 ? "1" : rest <= 3 ? "3" : "7";
  const text = rest <= 0 ? "Der Garmin-Schlüssel ist abgelaufen. Ohne neuen Schlüssel kommen keine Garmin-Daten mehr an." : `Der Garmin-Schlüssel läuft in ${rest} ${rest === 1 ? "Tag" : "Tagen"} ab. Erneuere ihn rechtzeitig, sonst kommen keine Garmin-Daten mehr an.`;
  return {
    schluessel: `warnung:schluessel:${expires}:${stufe}`,
    art: "warnung",
    bereich: "heute",
    wichtigkeit: 1,
    titel: rest <= 0 ? "Garmin-Schlüssel abgelaufen" : "Garmin-Schlüssel läuft bald ab",
    text,
    ursache: { empfehlung: "Anleitung unter Einstellungen › Hilfe › Anleitungen.", link: { href: "/einstellungen", label: "Einstellungen öffnen" } },
    stunden: 48,
  };
}

// Abruf fehlgeschlagen: der letzte Lauf im Protokoll ist gescheitert und seit mindestens 6 Stunden gab es keinen guten.
// Höchstens ein Hinweis pro Tag (Schlüssel enthält den Tag), egal wie oft der Abruf scheitert.
export async function abrufHinweis(sb: Any, uid: string, day: string): Promise<Hinweis | null> {
  const since = new Date(Date.now() - 48 * 3600e3).toISOString();
  const { data, error } = await sb.from("garmin_sync_runs").select("at, ok, message").eq("user_id", uid).gte("at", since).order("at", { ascending: false }).limit(40);
  if (error || !data?.length) return null;
  const runs = data as { at: string; ok: boolean; message: string | null }[];
  if (runs[0].ok) return null;
  const lastOk = runs.find((r) => r.ok);
  if (lastOk && Date.now() - Date.parse(lastOk.at) < 6 * 3600e3) return null;
  const seit = lastOk ? `Seit ${new Date(lastOk.at).toLocaleString("de-DE", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit" })} Uhr` : "Seit mindestens zwei Tagen";
  return {
    schluessel: `warnung:abruf:${day}`,
    art: "warnung",
    bereich: "heute",
    wichtigkeit: 1,
    titel: "Garmin-Abruf fehlgeschlagen",
    text: `${seit} kommen keine neuen Garmin-Daten an.`,
    ursache: { wert: runs[0].message?.slice(0, 160) || undefined, empfehlung: "Prüfe den Garmin-Schlüssel unter Einstellungen › Einrichtungs-Check.", link: { href: "/einstellungen", label: "Einstellungen öffnen" } },
    stunden: 24,
  };
}

// Periode verschoben: der erwartete Beginn (letzter Beginn + durchschnittliche Länge der letzten Zyklen) liegt mindestens 3 Tage zurück
// und seitdem ist keine Blutung eingetragen. Ab zwei beobachteten Zyklen. Einmal je Zyklus (Schlüssel enthält den letzten Beginn).
// Rechnung wie periodStarts/cycleLengths in lib/insights.ts und lib/cycle.ts.
export async function periodeHinweis(sb: Any, uid: string, day: string): Promise<Hinweis | null> {
  const { data, error } = await sb.from("diary_entries").select("day, bleeding").eq("user_id", uid).gte("day", addDays(day, -400)).lte("day", day).order("day");
  if (error || !data) return null;
  const rows = data as { day: string; bleeding: number | null }[];
  const bleed = new Set(rows.filter((r) => (r.bleeding ?? 0) >= 2).map((r) => r.day));
  const any = new Set(rows.filter((r) => (r.bleeding ?? 0) >= 1).map((r) => r.day));
  const starts = [...bleed].filter((d) => !any.has(addDays(d, -1)) && !any.has(addDays(d, -2))).sort();
  const lens: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const l = daysBetween(starts[i - 1], starts[i]);
    if (l >= 15 && l <= 60) lens.push(l);
  }
  const last = starts[starts.length - 1];
  const recent = lens.slice(-6);
  if (!last || recent.length < 2) return null;
  const mean = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
  const spaet = daysBetween(addDays(last, mean), day);
  if (spaet < 3 || spaet > 21) return null;
  if ([...any].some((d) => d > last && d <= day)) return null; // schwache Blutung seitdem: Beginn wird von der App entschieden
  return {
    schluessel: `periode:${last}`,
    art: "periode",
    bereich: "heute",
    wichtigkeit: 2,
    titel: "Deine Periode lässt auf sich warten",
    text: `Sie wäre nach etwa ${mean} Tagen dran gewesen, jetzt sind es ${spaet} Tage mehr. In der Perimenopause schwanken die Abstände oft. Trag den Beginn ein, sobald sie da ist.`,
    ursache: {
      wert: `Zyklustag ${daysBetween(last, day) + 1}`,
      ueblich: `sonst etwa ${mean} Tage`,
      warnung: "Bleibt sie über mehrere Wochen aus oder kommen Schmerzen dazu, bitte ärztlich abklären.",
      link: { href: "/zyklus", label: "Zyklus öffnen" },
    },
    stunden: 72,
  };
}
