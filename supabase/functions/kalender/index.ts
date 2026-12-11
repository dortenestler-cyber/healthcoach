// Health Coach · Edge Function "kalender"
// Abonnierbarer Kalender (ICS) mit den geplanten Einheiten aus planned_sessions.
// Anmeldung über einen eigenen Schlüssel in der Adresse (?key=hck_…), weil Kalender-Apps keine Kopfzeilen schicken.
// Gespeichert ist nur der Hash (Tabelle watch_tokens, Bezeichnung „Kalender …“). Wird mit --no-verify-jwt hochgeladen.
// Enthalten: Einheiten von 30 Tagen zurück bis 180 Tage voraus, ohne ausgelassene.

import { createClient } from "jsr:@supabase/supabase-js@2";

// deno-lint-ignore no-explicit-any
type Any = any;

const LABEL: Record<string, string> = { karate: "Karate", kettlebell: "Kettlebell", klettern: "Bouldern", ausdauer: "Ausdauer", sonstiges: "Training" };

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

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// Zeilen über 75 Zeichen umbrechen (RFC 5545), nach Zeichen statt Bytes ist für Umlaute hinreichend sicher
const fold = (line: string) => {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ch; } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
};
const ymd = (d: string) => d.replace(/-/g, "");
const addDays = (day: string, n: number) => {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

Deno.serve(async (req) => {
  const fail = (status: number, msg: string) => new Response(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  try {
    const token = (new URL(req.url).searchParams.get("key") ?? "").trim().toLowerCase();
    if (!/^hck_[0-9a-f]+$/.test(token)) return fail(401, "Schlüssel fehlt oder ist ungültig");
    const key = serviceKey();
    if (!key) return fail(500, "Server: Dienstschlüssel fehlt");
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
    const { data: tok, error: tokErr } = await sb.from("watch_tokens").select("id, user_id, label").eq("token_hash", await sha256(token)).maybeSingle();
    if (tokErr) return fail(500, "Server: " + tokErr.message);
    if (!tok || !String((tok as Any).label).startsWith("Kalender")) return fail(401, "Schlüssel fehlt oder ist ungültig");
    await sb.from("watch_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", (tok as Any).id);

    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await sb
      .from("planned_sessions")
      .select("id, day, sport, sport_label, time, duration_min, note, status")
      .eq("user_id", (tok as Any).user_id)
      .gte("day", addDays(today, -30))
      .lte("day", addDays(today, 180))
      .neq("status", "ausgelassen")
      .order("day");
    if (error) return fail(500, "Server: " + error.message);

    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Health Coach//Training//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Health Coach Training", "X-WR-TIMEZONE:Europe/Berlin", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
    for (const r of (data ?? []) as Any[]) {
      const name = r.sport_label || LABEL[r.sport] || "Training";
      const title = (r.status === "erledigt" ? "✓ " : "") + name;
      lines.push("BEGIN:VEVENT", `UID:${r.id}@healthcoach`, `DTSTAMP:${stamp}`, `SUMMARY:${esc(title)}`);
      const m = /^(\d{1,2}):(\d{2})$/.exec(r.time ?? "");
      if (m) {
        const start = new Date(`${r.day}T${m[1].padStart(2, "0")}:${m[2]}:00Z`);
        const end = new Date(start.getTime() + (r.duration_min || 60) * 60_000);
        const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z/, "");
        lines.push(`DTSTART;TZID=Europe/Berlin:${f(start)}`, `DTEND;TZID=Europe/Berlin:${f(end)}`);
      } else {
        lines.push(`DTSTART;VALUE=DATE:${ymd(r.day)}`, `DTEND;VALUE=DATE:${ymd(addDays(r.day, 1))}`);
      }
      if (r.note) lines.push(`DESCRIPTION:${esc(String(r.note))}`);
      lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    return new Response(lines.map(fold).join("\r\n") + "\r\n", {
      headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-cache" },
    });
  } catch (e) {
    return fail(500, "Server: " + (e instanceof Error ? e.message : String(e)));
  }
});
