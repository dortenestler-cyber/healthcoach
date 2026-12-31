// Service-Worker-Negativtests: Kontowechsel, Abmelden, Offline, keine Anmeldung, Pilot-Tabellen.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const store = new Map();
const caches = {
  keys: async () => [...store.keys()],
  delete: async (k) => store.delete(k),
  open: async (k) => {
    if (!store.has(k)) store.set(k, new Map());
    const m = store.get(k);
    return { put: async (u, r) => void m.set(u, r), match: async (u) => m.get(u), add: async () => {} };
  },
};
let status = 200, online = true, handler, listeners = {};
let exp = () => Math.floor(Date.now() / 1000) + 3600;
const jwt = (sub, role = "authenticated", extra = {}) =>
  "x." + Buffer.from(JSON.stringify({ sub, role, exp: exp(), session_id: "s1", ...extra })).toString("base64url") + ".y";
const self = { location: { origin: "https://app.test" }, addEventListener: (t, f) => (listeners[t] = f), clients: { claim() {} }, skipWaiting() {} };
vm.runInNewContext(readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8"), {
  self, caches, URL, fetch: async () => { if (!online) throw Error("offline"); return { ok: true, status, headers: new Headers(), clone() { return this; }, tag: "net" }; },
  console, Promise, atob, JSON, RegExp, Response, Date, Number, String,
});
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
async function get(path, auth, extra = "") {
  let out;
  const req = { method: "GET", url: "https://p.supabase.co/rest/v1/" + path + extra, mode: "cors", headers: new Headers(auth ? { authorization: "Bearer " + auth } : {}) };
  listeners.fetch({ request: req, respondWith: (p) => (out = p) });
  return out && (await out.then((r) => r, (e) => "error"));
}
const url = (p) => new URL("https://p.supabase.co/rest/v1/" + p);
const g = (p, a) => get(p, a);
// Patch URL global usage: sw uses new URL(req.url).hostname — fine in node.
assert.equal((await g("body_measurements?x=1", jwt(A))).tag, "net");
online = false;
assert.equal((await g("body_measurements?x=1", jwt(A))).tag, "net"); // eigener Treffer
assert.equal(await g("body_measurements?x=1", jwt(B)), "error"); // Kontowechsel: kein fremder Treffer
assert.equal(await g("body_measurements?x=1", jwt(A)), "error"); // Daten von A wurden beim Wechsel verworfen
online = true;
assert.equal(await g("body_measurements?x=1", jwt("x", "anon")), undefined); // öffentlicher Schlüssel: nie speichern
assert.equal(await g("body_measurements?x=1", null), undefined);
assert.equal(await g("food_log?x=1", jwt(A)), undefined); // Pilot-Tabelle: Netz, nie Cache
assert.equal(await g("body_measurements?select=day,pilot:day", jwt(A)), undefined);
await g("body_measurements?y=2", jwt(A));
// Manipulierte/abgelaufene Token offline
online = true;
await g("weights?z", jwt(A));
online = false;
assert.equal((await g("weights?z", jwt(A))).tag, "net"); // gültig: Treffer
assert.equal(await g("weights?z", jwt(A, "authenticated", { session_id: "other" })), "error"); // andere Sitzung
assert.equal(await g("weights?z", jwt(A, "authenticated", { exp: Math.floor(Date.now() / 1000) - 10 })), "error"); // abgelaufen
assert.equal(await g("weights?z", jwt(A, "authenticated", { exp: undefined })), undefined); // ohne Ablauf ignoriert
assert.equal(await g("weights?z", "a.b"), undefined); // keine gültige Form
assert.equal(await g("weights?z", "x." + Buffer.from('{"sub":"' + A + '","role":"service_role","exp":9999999999}').toString("base64url") + ".y"), undefined);
online = true;
status = 401; // Server lehnt Token ab: Speicher wird geleert
await g("weights?z", jwt(A));
status = 200;
online = false;
assert.equal(await g("weights?z", jwt(A)), "error");
online = true;
await g("body_measurements?y=2", jwt(A));
await listeners.message({ data: "abgemeldet", waitUntil: (p) => p });
await new Promise((r) => setTimeout(r));
assert.deepEqual([...store.keys()].filter((k) => k.startsWith("hc-daten")), []);
console.log("Service worker isolation passed");
