// Läuft gegen einen LOKALEN Supabase-Stack (supabase start) mit synthetischen Konten und echten JWTs.
// Umgebung: API_URL, ANON_KEY, SERVICE_ROLE_KEY, JWT_SECRET, DB_URL (aus `supabase status -o env`).
import pg from "pg";
import { createHmac, createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gateway } from "./gateway.mjs";
const env = process.env;
for (const k of ["API_URL", "ANON_KEY", "SERVICE_ROLE_KEY", "JWT_SECRET", "DB_URL"]) assert.ok(env[k], k + " fehlt");
assert.match(env.API_URL, /^http:\/\/(127\.0\.0\.1|localhost)/, "nur lokaler Stack");
const sql = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const admin = new pg.Client({ connectionString: env.DB_URL });
await admin.connect();
for (const f of ["01-food.sql", "02-bridge.sql"]) await admin.query(sql(f));
const pw = randomBytes(12).toString("hex");
await admin.query(`alter role pilot_gateway login password '${pw}'`);
const gw = new pg.Client({ connectionString: env.DB_URL.replace(/\/\/[^@]*@/, "//pilot_gateway:" + pw + "@") });
await gw.connect();

const api = (path, { method = "GET", jwt, body, key = env.ANON_KEY } = {}) =>
  fetch(env.API_URL + path, { method, headers: { apikey: key, authorization: "Bearer " + (jwt ?? key), "content-type": "application/json", prefer: "return=representation" }, body: body && JSON.stringify(body) });
async function user() {
  const email = "pilot-" + randomUUID() + "@example.invalid", password = randomBytes(16).toString("hex");
  const c = await api("/auth/v1/admin/users", { method: "POST", key: env.SERVICE_ROLE_KEY, body: { email, password, email_confirm: true } });
  assert.equal(c.status, 200);
  const s = await (await api("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } })).json();
  assert.ok(s.access_token);
  return { id: s.user.id, jwt: s.access_token };
}
const A = await user(), B = await user();
const rpc = (u, scopes, verifier) => api("/rest/v1/rpc/pilot_access", { method: "POST", jwt: u?.jwt, body: { scopes, verifier } });
const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const forge = (claims, secret = env.JWT_SECRET) => { const h = b64({ alg: "HS256", typ: "JWT" }) + "." + b64(claims); return h + "." + createHmac("sha256", secret).update(h).digest("base64url"); };

// Freigabe nur mit echtem Konto-JWT
const raw = randomBytes(32).toString("hex");
assert.ok((await rpc(null, ["food.read"], hash(raw))).status >= 400); // nur öffentlicher Schlüssel
const now = Math.floor(Date.now() / 1000);
assert.equal((await rpc({ jwt: forge({ sub: A.id, role: "authenticated", aud: "authenticated", exp: now - 60 }) }, ["food.read"], hash(raw))).status, 401); // abgelaufen
assert.equal((await rpc({ jwt: forge({ sub: A.id, role: "authenticated", aud: "authenticated", exp: now + 600 }, "falsches-geheimnis-falsches-geheimnis") }, ["food.read"], hash(raw))).status, 401); // falsche Signatur
assert.equal((await rpc({ jwt: A.jwt.slice(0, -3) + "AAA" }, ["food.read"], hash(raw))).status, 401); // manipuliert
assert.ok((await rpc(A, ["medications.read"], hash(raw))).status >= 400); // Bereich nicht freigebbar
assert.ok((await rpc(A, ["coach.read"], hash(raw))).status >= 400);
assert.ok((await rpc(A, ["food.read"], "xyz")).status >= 400);
assert.ok((await api("/rest/v1/rpc/pilot_command", { method: "POST", jwt: A.jwt, body: { verifier: hash(raw), command: {} } })).status >= 400); // nur Gateway-Rolle
assert.ok((await api("/rest/v1/access?select=*", { jwt: A.jwt })).status >= 400); // privates Schema nicht erreichbar
assert.ok((await api("/rest/v1/rpc/pilot_access", { method: "POST", jwt: A.jwt, body: { scopes: ["food.read"], verifier: hash(raw), owner: B.id } })).status >= 400); // kein Fremd-Parameter
assert.equal((await rpc(A, ["food.read", "food.write", "weight.write", "weight.read", "training.read"], hash(raw))).status, 204);

const send = async (body, token = raw) => {
  const text = JSON.stringify(body);
  return gateway(gw, async () => true)(new Request("https://x.invalid", { method: "POST", body: text, headers: { "content-type": "application/json", "content-length": String(Buffer.byteLength(text)), authorization: "Bearer hc1_" + token } }));
};
const day = new Date().toISOString().slice(0, 10);
const cmd = (op, x = {}) => ({ op, id: randomUUID(), day, ...x });
const food = cmd("food.write", { kcal: 500, protein: 30 });
assert.equal((await send(food)).status, 200);
assert.equal((await send(food)).status, 200); // Wiederholung
assert.equal((await send(cmd("training.write", { sport: "karate" }))).status, 403); // nicht freigegeben
assert.equal((await send(cmd("food.read"), randomBytes(32).toString("hex"))).status, 403);
const sum = await (await send(cmd("food.read"))).json();
assert.equal(sum.data.kcal, 500);
const rowsA = await (await api("/rest/v1/food_log?select=kcal", { jwt: A.jwt })).json();
assert.equal(rowsA.length, 1);
assert.equal((await (await api("/rest/v1/food_log?select=kcal", { jwt: B.jwt })).json()).length, 0); // B sieht nichts
assert.ok((await api("/rest/v1/food_log", { method: "POST", jwt: B.jwt, body: { user_id: A.id, day, kcal: 1, protein: 1 } })).status >= 400);
assert.ok((await api("/rest/v1/food_goals", { method: "POST", jwt: A.jwt, body: { kcal: 900, protein: 100 } })).status >= 400);
// Gewicht lässt Taille unberührt
await api("/rest/v1/body_measurements", { method: "POST", jwt: A.jwt, body: { day, waist_cm: 80.5 } });
assert.equal((await send(cmd("weight.write", { kg: 61.5 }))).status, 200);
const bm = (await (await api("/rest/v1/body_measurements?select=weight_kg,waist_cm", { jwt: A.jwt })).json())[0];
assert.equal(Number(bm.weight_kg), 61.5); assert.equal(Number(bm.waist_cm), 80.5);
// Das Gateway-Konto liest keine Tabellen direkt
await assert.rejects(gw.query("select * from public.food_log"));
await assert.rejects(gw.query("select * from pilot_private.access"));
// B kann A nicht widerrufen, A kann widerrufen
assert.equal((await rpc(B, [], null)).status, 204);
assert.equal((await send(cmd("food.read"))).status, 200);
assert.equal((await rpc(A, [], null)).status, 204);
assert.equal((await send(cmd("food.read"))).status, 403);
// Konto löschen entfernt Freigabe und Daten
assert.equal((await rpc(B, ["food.read"], hash(raw + "b"))).status, 204);
assert.equal((await api("/auth/v1/admin/users/" + B.id, { method: "DELETE", key: env.SERVICE_ROLE_KEY })).status, 200);
assert.equal(Number((await admin.query("select count(*) c from pilot_private.access where owner_id=$1", [B.id])).rows[0].c), 0);
// Wiederherstellungsmodus: alle Freigaben verwerfen
await rpc(A, ["food.read"], hash(raw));
await admin.query("select pilot_private.after_restore()");
assert.equal((await send(cmd("food.read"))).status, 403);
await gw.end(); await admin.end();
console.log("Local Supabase stack passed");
