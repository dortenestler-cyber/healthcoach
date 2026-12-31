// Service-Worker-Negativtests: Daten werden nie gespeichert, egal welches Token (gültig, manipuliert, abgelaufen).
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
    return { put: async (u, r) => void m.set(u?.url ?? u, r), match: async (u) => m.get(u?.url ?? u), add: async () => {} };
  },
};
const listeners = {};
const self = { location: { origin: "https://app.test" }, addEventListener: (t, f) => (listeners[t] = f), clients: { claim() {} }, skipWaiting() {} };
let online = true;
vm.runInNewContext(readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8"), {
  self, caches, URL, console, Promise, Response,
  fetch: async () => { if (!online) throw Error("offline"); return { ok: true, status: 200, headers: new Headers(), clone() { return this; } }; },
});
const jwt = (claims) => "x." + Buffer.from(JSON.stringify(claims)).toString("base64url") + ".y";
const now = Math.floor(Date.now() / 1000);
function fetchEvent(url, auth, mode = "cors", origin = "https://p.supabase.co") {
  let handled = false;
  const request = { method: "GET", url: origin + url, mode, headers: new Headers(auth ? { authorization: "Bearer " + auth } : {}) };
  listeners.fetch({ request, respondWith: () => (handled = true) });
  return handled;
}
// Alle Datenanfragen gehen am Service Worker vorbei, mit jedem Token
const A = "11111111-1111-1111-1111-111111111111";
for (const t of [
  jwt({ sub: A, role: "authenticated", exp: now + 3600 }),
  jwt({ sub: A, role: "authenticated", exp: now - 3600 }),
  jwt({ sub: A, role: "service_role", exp: now + 3600 }),
  "kaputt", "a.b.c", null,
])
  for (const p of ["/rest/v1/body_measurements?x=1", "/rest/v1/food_log", "/rest/v1/garmin_daily?select=*", "/functions/v1/coach", "/auth/v1/user"])
    assert.equal(fetchEvent(p, t), false, p);
assert.deepEqual([...store.keys()].filter((k) => k.startsWith("hc-daten")), []);
// Statische Hülle bleibt offline lesbar
assert.equal(fetchEvent("/_next/static/a.js", null, "no-cors", "https://app.test"), true);
assert.equal(fetchEvent("/gesundheit", null, "navigate", "https://app.test"), true);
// Alte Datenablage aus früheren Versionen wird beim Aktivieren und Abmelden gelöscht
store.set("hc-daten", new Map([["x", 1]])); store.set("hc-daten-" + A, new Map([["x", 1]])); store.set("hc-v2-seiten", new Map());
await new Promise((r) => listeners.activate({ waitUntil: (p) => p.then(r) }));
assert.deepEqual([...store.keys()].filter((k) => k.startsWith("hc-daten")), []);
store.set("hc-daten", new Map());
await listeners.message({ data: "abgemeldet", waitUntil: (p) => p });
await new Promise((r) => setTimeout(r));
assert.equal(store.has("hc-daten"), false);
console.log("Service worker isolation passed");
