// Health Coach · Edge Function "health-import"
// Nimmt Daten aus Apple Health entgegen, die ein iOS-Kurzbefehl schickt (Ersatz, solange der Garmin-Abruf nicht läuft).
// Anmeldung mit einem eigenen Kurzbefehl-Schlüssel (Authorization: Bearer hck_…), gespeichert ist nur der Hash
// (Tabelle watch_tokens, Bezeichnung „Kurzbefehl …“). Wird ohne Supabase-Login-Prüfung hochgeladen (--no-verify-jwt).
//
// Schreibt in dieselben Tabellen wie garmin-sync (garmin_daily, garmin_activities), ohne Doppelungen:
//  - Tageswerte: Zeile mit Garmin-Daten wird nur in leeren Feldern ergänzt, Zeile aus Apple Health wird aktualisiert.
//  - Einheiten: bekommen eine negative activity_id (aus der Startzeit). Gibt es zur selben Zeit schon eine Garmin-Einheit, wird sie übersprungen.
//    Kommt die Garmin-Einheit später, räumt garmin-sync die Apple-Zeile weg.
//
// Eingabe (POST, JSON), alles optional:
//  { day?, steps?, resting_hr?, active_kcal?, days?: [{ day, steps, resting_hr, active_kcal }],
//    sleep?: [{ start, end, stage }], workouts?: [{ type, start, end, distance_km?, kcal?, avg_hr?, max_hr? }] }

import { createClient } from "jsr:@supabase/supabase-js@2";

const TZ = "Europe/Berlin";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) => {
  if (status >= 400) console.error(`health-import ${status}: ${JSON.stringify(body)}`);
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
};

// deno-lint-ignore no-explicit-any
type Any = any;

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function serviceKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    return keys.default ?? Object.values(keys)[0];
  } catch {
    return "";
  }
}

const parts = new Intl.DateTimeFormat("sv-SE", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
function local(ms: number): { day: string; minute: number; stamp: string } {
  const p = Object.fromEntries(parts.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`;
  return { day, minute: Number(p.hour) * 60 + Number(p.minute), stamp: `${day}T${p.hour}:${p.minute}:${p.second}` };
}

// Zeitangabe aus dem Kurzbefehl (ISO mit Zone) in Millisekunden. Ohne Zone gilt die Zeit in Berlin.
function toMs(v: unknown): number | null {
  if (typeof v !== "string" || !v.trim()) return null;
  let s = v.trim().replace(" ", "T");
  if (!/(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    // Berliner Ortszeit: Versatz zur Zeit aus UTC-Lesart bestimmen
    const asUtc = Date.parse(s + "Z");
    if (!Number.isFinite(asUtc)) return null;
    const l = local(asUtc);
    const shown = Date.parse(l.stamp + "Z");
    return asUtc - (shown - asUtc);
  }
  const ms = Date.parse(s);
  return Number.isFinite(ms) ? ms : null;
}

const numOrNull = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : Number(v);
  return v === null || v === undefined || v === "" || !Number.isFinite(n) ? null : n;
};

// Schlafphase aus Apple Health (deutsch oder englisch) → Gruppe
function stageOf(raw: unknown): "deep" | "rem" | "light" | "awake" | "asleep" | null {
  const s = String(raw ?? "").toLowerCase();
  if (/tief|deep/.test(s)) return "deep";
  if (/rem/.test(s)) return "rem";
  if (/kern|core|leicht|light/.test(s)) return "light";
  if (/wach|awake/.test(s)) return "awake";
  if (/im bett|in bed/.test(s)) return null;
  if (/schlaf|asleep|unspec|nicht angegeben/.test(s)) return "asleep";
  return null;
}

type Seg = { s: number; e: number; stage: NonNullable<ReturnType<typeof stageOf>> };

// Nächte aus den Schlafabschnitten: Lücken über 90 Minuten trennen, der längste Abschnitt je Aufwachtag zählt
function nights(segs: Seg[]): Map<string, Record<string, number>> {
  segs.sort((a, b) => a.s - b.s);
  const groups: Seg[][] = [];
  for (const g of segs) {
    const last = groups[groups.length - 1];
    if (last && g.s - last[last.length - 1].e <= 90 * 60_000) last.push(g);
    else groups.push([g]);
  }
  const out = new Map<string, Record<string, number>>();
  let best = new Map<string, number>();
  for (const grp of groups) {
    const sumOf = (st: string) => Math.round(grp.filter((x) => x.stage === st).reduce((t, x) => t + (x.e - x.s) / 1000, 0));
    const deep = sumOf("deep"), rem = sumOf("rem"), light = sumOf("light"), awake = sumOf("awake"), asleep = sumOf("asleep");
    const total = deep + rem + light + asleep;
    if (total < 20 * 60) continue; // weniger als 20 Minuten: kein Schlaf
    const start = grp[0].s, end = Math.max(...grp.map((x) => x.e));
    const ld = local(end);
    if ((best.get(ld.day) ?? 0) >= total) continue;
    best.set(ld.day, total);
    const staged = deep + rem + light > 0;
    out.set(ld.day, {
      sleep_seconds: total,
      ...(staged ? { sleep_deep_s: deep, sleep_rem_s: rem, sleep_light_s: light + asleep } : {}),
      sleep_awake_s: awake,
      sleep_start_min: local(start).minute,
      sleep_end_min: ld.minute,
    });
  }
  return out;
}

// Apple-Name der Einheit → Garmin-Typ, damit die App sie wie gewohnt benennt
function typeKey(raw: unknown): string {
  const s = String(raw ?? "").toLowerCase();
  const map: [RegExp, string][] = [
    [/lauf|jogg|run/, "running"],
    [/wander|hik/, "hiking"],
    [/rad|cycl|bik/, "cycling"],
    [/gehen|walk|spazier/, "walking"],
    [/kraft|strength|weight/, "strength_training"],
    [/bould/, "bouldering"],
    [/kletter|climb/, "rock_climbing"],
    [/schwimm|swim/, "lap_swimming"],
    [/yoga/, "yoga"],
    [/pilates/, "pilates"],
    [/hiit|intervall|high intensity/, "hiit"],
    [/kampf|martial|karate|box/, "mixed_martial_arts"],
  ];
  return map.find(([re]) => re.test(s))?.[1] ?? "other";
}

Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return json(405, { error: "Nur POST" });
    let token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
    if (!/^hck_/i.test(token)) return json(401, { error: "Kurzbefehl-Schlüssel fehlt" });
    token = "hck_" + token.slice(4);
    if (/^hck_[0-9a-f]+$/i.test(token)) token = token.toLowerCase();

    const key = serviceKey();
    if (!key) return json(500, { error: "Server: Dienstschlüssel fehlt" });
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
    const { data: tok, error: tokErr } = await sb.from("watch_tokens").select("id, user_id").eq("token_hash", await sha256(token)).maybeSingle();
    if (tokErr) return json(500, { error: "Server: " + tokErr.message });
    if (!tok) return json(401, { error: "Kurzbefehl-Schlüssel ungültig" });
    const uid = (tok as Any).user_id as string;
    await sb.from("watch_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", (tok as Any).id);

    const body = (await req.json().catch(() => ({}))) as Any;
    const nowMs = Date.now();
    const today = local(nowMs).day;

    // 1) Tageswerte sammeln
    const days = new Map<string, Record<string, number>>();
    const put = (day: string, vals: Record<string, number | null>) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      const cur = days.get(day) ?? {};
      for (const [k, v] of Object.entries(vals)) if (v !== null) cur[k] = v;
      days.set(day, cur);
    };
    const daily = (d: Any, fallbackDay: string) => {
      const steps = numOrNull(d?.steps);
      const rhr = numOrNull(d?.resting_hr);
      const kcal = numOrNull(d?.active_kcal);
      put(String(d?.day ?? fallbackDay).slice(0, 10), {
        steps: steps !== null && steps >= 0 && steps < 150_000 ? Math.round(steps) : null,
        resting_hr: rhr !== null && rhr >= 30 && rhr <= 130 ? Math.round(rhr) : null,
        active_kcal: kcal !== null && kcal >= 0 && kcal < 10_000 ? Math.round(kcal) : null,
      });
    };
    if (body?.steps !== undefined || body?.resting_hr !== undefined || body?.active_kcal !== undefined) daily(body, String(body?.day ?? today));
    for (const d of (Array.isArray(body?.days) ? body.days : []).slice(0, 14)) daily(d, today);

    const segs: Seg[] = [];
    for (const x of (Array.isArray(body?.sleep) ? body.sleep : []).slice(0, 600)) {
      const s = toMs(x?.start), e = toMs(x?.end), stage = stageOf(x?.stage);
      if (s !== null && e !== null && e > s && stage) segs.push({ s, e, stage });
    }
    for (const [day, vals] of nights(segs)) put(day, vals);

    // 2) Tageswerte schreiben: Garmin-Werte bleiben, Lücken werden gefüllt
    const notes: string[] = [];
    let dayCount = 0;
    for (const [day, vals] of days) {
      const { data: ex, error: exErr } = await sb.from("garmin_daily").select("*").eq("user_id", uid).eq("day", day).maybeSingle();
      if (exErr) return json(500, { error: exErr.message });
      const row = ex as Any;
      // Zeile gehört Apple Health, solange Garmin sie nicht danach überschrieben hat (synced_at bleibt bei Apple-Zeilen auf Tagesbeginn)
      const appleOwned = !!row && !!row.apple_at && new Date(row.synced_at).getTime() <= new Date(row.apple_at).getTime();
      const garminOwned = !!row && !appleOwned;
      const write: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(vals)) {
        if (garminOwned && row[k] !== null && row[k] !== undefined) continue; // Garmin-Wert behalten
        write[k] = v;
      }
      if (!Object.keys(write).length) continue;
      const stamp = new Date().toISOString();
      let res;
      if (garminOwned) {
        res = await sb.from("garmin_daily").update(write).eq("user_id", uid).eq("day", day);
      } else {
        res = await sb.from("garmin_daily").upsert(
          { user_id: uid, day, ...write, apple_at: stamp, ...(row ? {} : { synced_at: `${day}T00:00:00Z` }) },
          { onConflict: "user_id,day" },
        );
      }
      if (res.error) {
        const m = /apple_at/.test(res.error.message) ? "Die Datenbank-Spalte apple_at fehlt noch (Migration 20261214090000_apple_health)." : res.error.message;
        return json(500, { error: m });
      }
      dayCount++;
    }

    // 3) Einheiten
    let actCount = 0, skipped = 0;
    for (const w of (Array.isArray(body?.workouts) ? body.workouts : []).slice(0, 30)) {
      const s = toMs(w?.start);
      const e = toMs(w?.end);
      if (s === null || e === null || e <= s) continue;
      const dur = Math.round((e - s) / 1000);
      if (dur < 60) continue;
      const startLocal = local(s).stamp;
      const lo = local(s - 20 * 60_000).stamp, hi = local(s + 20 * 60_000).stamp;
      const { data: near, error: nearErr } = await sb
        .from("garmin_activities").select("activity_id").eq("user_id", uid).gt("activity_id", 0).gte("start_local", lo).lte("start_local", hi).limit(1);
      if (nearErr) return json(500, { error: nearErr.message });
      if ((near ?? []).length) { skipped++; continue; }
      const km = numOrNull(w?.distance_km);
      const hr = numOrNull(w?.avg_hr), mx = numOrNull(w?.max_hr);
      const type = typeKey(w?.type);
      const { error } = await sb.from("garmin_activities").upsert({
        user_id: uid,
        activity_id: -Math.floor(s / 1000),
        type_key: type,
        name: String(w?.type ?? "").slice(0, 60) || null,
        start_local: startLocal,
        duration_s: dur,
        distance_m: km !== null && km > 0 ? Math.round(km * 1000) : null,
        avg_hr: hr !== null && hr >= 30 && hr <= 230 ? Math.round(hr) : null,
        max_hr: mx !== null && mx >= 30 && mx <= 230 ? Math.round(mx) : null,
        apple_at: new Date().toISOString(),
        synced_at: `${local(s).day}T00:00:00Z`,
      }, { onConflict: "user_id,activity_id" });
      if (error) {
        const m = /apple_at/.test(error.message) ? "Die Datenbank-Spalte apple_at fehlt noch (Migration 20261214090000_apple_health)." : error.message;
        return json(500, { error: m });
      }
      actCount++;
    }

    return json(200, { ok: true, days: dayCount, workouts: actCount, skipped_garmin: skipped, notes });
  } catch (e) {
    return json(500, { error: e instanceof Error ? e.message : String(e) });
  }
});
