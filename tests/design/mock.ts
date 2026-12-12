import type { Page } from "@playwright/test";

// Feste Zeit: Samstag 12.12.2026, 10:00 Uhr (Berlin)
export const FESTE_ZEIT = new Date("2026-12-12T09:00:00Z");

const SUPABASE = "http://127.0.0.1:54321";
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

// Stellt vor dem Laden alles auf einen festen Stand: angemeldet, feste Zeit, festes Wetter, Supabase leer.
export async function vorbereiten(page: Page) {
  await page.clock.setFixedTime(FESTE_ZEIT);
  await page.addInitScript(
    ([sess, jetzt]) => {
      localStorage.setItem("sb-127-auth-token", JSON.stringify(sess));
      localStorage.setItem("hc-wetter-v2", JSON.stringify({ art: "wolkig", nacht: false, temp: 8, at: jetzt, ort: "Nürnberg" }));
    },
    [sitzung(), FESTE_ZEIT.getTime()] as const,
  );
  // Alles Externe sperren: nur die App selbst und die Supabase-Attrappe antworten
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:3100)/, async (route) => {
    const url = route.request().url();
    if (url.startsWith(SUPABASE + "/rest/v1/")) {
      // Einrichtung gilt als erledigt, sonst käme der Willkommensdialog
      if (url.startsWith(SUPABASE + "/rest/v1/settings")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ data: { setupDone: true, birthYear: 1976, waterGoal: 2000, features: { zyklus: true, perimenopause: true, medikamente: true, krankheit: true, verletzung: true, muskeln: true, kettlebell: true, bouldern: true, karate: true } } }]) });
      const einzeln = (route.request().headers()["accept"] ?? "").includes("vnd.pgrst.object");
      if (einzeln) return route.fulfill({ status: 406, contentType: "application/json", body: JSON.stringify({ code: "PGRST116", message: "no rows", details: null, hint: null }) });
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "content-range": "*/0" }, body: "[]" });
    }
    if (url.startsWith(SUPABASE + "/functions/v1/")) return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    if (url.startsWith(SUPABASE + "/auth/v1/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: sitzung().user }) });
    return route.abort();
  });
}
