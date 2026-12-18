import type { Page } from "@playwright/test";
import { Db } from "./db";

// Feste Zeit: Samstag 12.12.2026, 10:00 Uhr (Berlin)
export const FESTE_ZEIT = new Date("2026-12-12T09:00:00Z");

// Gleicher Ursprung wie die App (Port 3100), damit keine Browser-Vorabfrage (CORS) nötig ist; Playwright erlaubt dabei kein PATCH
const SUPABASE = "http://127.0.0.1:3100/__sb";
export const SUPABASE_ENV = { NEXT_PUBLIC_SUPABASE_URL: SUPABASE, NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-key" };

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");

function sitzung() {
  const exp = Math.floor(FESTE_ZEIT.getTime() / 1000) + 10 * 365 * 86400;
  const user = { id: "00000000-0000-0000-0000-000000000001", aud: "authenticated", role: "authenticated", email: "test@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  return {
    access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated" })}.sig`,
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: 10 * 365 * 86400,
    expires_at: exp,
    user,
  };
}

const EINSTELLUNGEN = { setupDone: true, birthYear: 1976, waterGoal: 2000, features: { zyklus: true, perimenopause: true, medikamente: true, krankheit: true, verletzung: true, muskeln: true, kettlebell: true, bouldern: true, karate: true } };

// Stellt vor dem Laden alles auf einen festen Stand: angemeldet, feste Zeit, festes Wetter, Supabase leer.
export async function vorbereiten(page: Page, db: Db = new Db()) {
  await page.clock.setFixedTime(FESTE_ZEIT);
  await page.addInitScript(
    ([sess, jetzt]) => {
      localStorage.setItem("sb-127-auth-token", JSON.stringify(sess));
      localStorage.setItem("hc-wetter-v2", JSON.stringify({ art: "wolkig", nacht: false, temp: 8, at: jetzt, ort: "Nürnberg" }));
    },
    [sitzung(), FESTE_ZEIT.getTime()] as const,
  );
  // Alles Externe sperren: nur die App selbst und die Supabase-Attrappe antworten
  await page.route(/^https?:\/\//, async (route) => {
    const url = route.request().url();
    if (url.startsWith(SUPABASE + "/rest/v1/")) {
      const u = new URL(url);
      const tabelle = u.pathname.replace("/__sb/rest/v1/", "");
      // Einrichtung gilt als erledigt, sonst käme der Willkommensdialog
      if (tabelle === "settings" && db.rows("settings").length === 0) db.rows("settings").push({ data: EINSTELLUNGEN });
      const r = db.antwort(route.request().method(), tabelle, u.searchParams, route.request().headers(), (() => { const t = route.request().postData(); try { return t ? JSON.parse(t) : null; } catch { return null; } })());
      return route.fulfill(r);
    }
    if (url.startsWith(SUPABASE + "/functions/v1/")) return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    if (url.startsWith(SUPABASE + "/auth/v1/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: sitzung().user }) });
    if (url.startsWith("http://127.0.0.1:3100/")) return route.continue();
    return route.abort();
  });
}
