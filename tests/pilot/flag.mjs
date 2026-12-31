// Staging-Schalter: nur aktiv, wenn der Wert genau dem Host der Supabase-Adresse entspricht.
import assert from "node:assert/strict";
const { pilotEnabled } = await import("../../lib/pilot.ts");
const set = (flag, url) => { for (const [k, v] of [["NEXT_PUBLIC_PILOT_STAGING", flag], ["NEXT_PUBLIC_SUPABASE_URL", url]]) v === undefined ? delete process.env[k] : (process.env[k] = v); return pilotEnabled(); };
assert.equal(set(undefined, "https://abc.supabase.co"), false); // Produktion: aus
assert.equal(set("127.0.0.1", "https://abc.supabase.co"), false); // falscher Host
assert.equal(set("abc.supabase.co", "https://abc.supabase.co"), true); // nur bewusst gesetzt
assert.equal(set("127.0.0.1", "http://127.0.0.1:54321"), true);
assert.equal(set("1", "http://127.0.0.1:54321"), false);
assert.equal(set("127.0.0.1", "kaputt"), false);
assert.equal(set("", "http://127.0.0.1:54321"), false);
console.log("Pilot flag passed");
