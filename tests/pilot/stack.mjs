// Läuft gegen einen LOKALEN Supabase-Stack (supabase start) mit synthetischen Konten und echten JWTs.
// Umgebung: API_URL, ANON_KEY, SERVICE_ROLE_KEY, JWT_SECRET, DB_URL (aus `supabase status -o env`).
import pg from "pg";
import { createHmac, createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gateway } from "./gateway.mjs";
import { mealPhoto, supabaseAuth } from "./meal-photo.mjs";
import { cleanJPEG } from "./jpeg.mjs";
import jpegjs from "jpeg-js";
import { execSync, spawnSync } from "node:child_process";
import { createServer } from "node:http";
const env = process.env;
for (const k of ["API_URL", "ANON_KEY", "SERVICE_ROLE_KEY", "JWT_SECRET", "DB_URL"]) assert.ok(env[k], k + " fehlt");
const local = (u) => ["127.0.0.1", "localhost", "::1", "[::1]"].includes(new URL(u).hostname);
assert.ok(local(env.API_URL) && local(env.DB_URL), "nur lokaler Stack: API_URL und DB_URL müssen auf localhost zeigen");
assert.equal(env.PILOT_LOCAL_ONLY, "1", "PILOT_LOCAL_ONLY=1 fehlt (Sperre gegen fremde Datenbanken)");
const edgeUpstream = [];
if (env.EDGE_URL) {
  const mock = createServer((req, res) => { let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => { edgeUpstream.push({ key: req.headers["x-api-key"], body: b }); res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ content: [{ text: JSON.stringify({ kcal: 333, protein: 22, uncertain: false }) }] })); }); });
  await new Promise((r) => mock.listen(8788, "0.0.0.0", r));
}
const sql = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const admin = new pg.Client({ connectionString: env.DB_URL });
await admin.connect();
for (const f of ["01-food.sql", "02-bridge.sql"]) await admin.query(sql(f));
const pw = randomBytes(12).toString("hex");
await admin.query(`alter role pilot_gateway login password '${pw}'`);
const gwUrl = env.DB_URL.replace(/\/\/[^@]*@/, "//pilot_gateway:" + pw + "@");
const gw = new pg.Client({ connectionString: gwUrl });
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

// --- Parallele, voneinander unabhängige Verbindungen: Widerruf gegen Schreiben, gleiche Vorgangs-ID
const pool = [];
for (let i = 0; i < 8; i++) { const c = new pg.Client({ connectionString: gwUrl }); await c.connect(); pool.push(c); }
const raw3 = randomBytes(32).toString("hex");
assert.equal((await rpc(A, ["food.write", "food.read"], hash(raw3))).status, 204);
const sendOn = (c, body) => { const text = JSON.stringify(body); return gateway(c, async () => true)(new Request("https://x.invalid", { method: "POST", body: text, headers: { "content-type": "application/json", "content-length": String(Buffer.byteLength(text)), authorization: "Bearer hc1_" + raw3 } })); };
const same = cmd("food.write", { kcal: 111, protein: 1 });
const rs = await Promise.all(pool.map((c, i) => sendOn(c, i % 2 ? same : { ...same, kcal: 112 })));
assert.equal(rs.filter((r) => r.status === 200).length >= 1, true);
assert.equal(Number((await admin.query("select count(*) c from public.food_log where kcal in (111,112)")).rows[0].c), 1); // genau eine Buchung
const before = Number((await admin.query("select count(*) c from public.food_log")).rows[0].c);
const writes = Promise.all(pool.flatMap((c) => [1, 2, 3].map(() => sendOn(c, cmd("food.write", { kcal: 200, protein: 2 })))));
const revoke = rpc(A, [], null);
const [wr, rv] = await Promise.all([writes, revoke]);
assert.equal(rv.status, 204);
const accepted = wr.filter((r) => r.status === 200).length;
assert.equal(Number((await admin.query("select count(*) c from public.food_log")).rows[0].c), before + accepted); // keine Phantomzeilen
const after = await Promise.all(pool.map((c) => sendOn(c, cmd("food.write", { kcal: 300, protein: 3 }))));
assert.ok(after.every((r) => r.status === 403)); // nach Widerruf geht nichts mehr durch
assert.equal(Number((await admin.query("select count(*) c from public.food_log where kcal=300")).rows[0].c), 0);
await Promise.all(pool.map((c) => c.end()));

// --- Dieselben Abfragen wie die Seite gegen echtes PostgREST (Feldnamen, Zeitgrenzen)
const sel = JSON.parse(readFileSync(new URL("selects.json", import.meta.url), "utf8"));
const next = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
await admin.query("insert into public.garmin_activities(user_id,activity_id,type_key,name,start_local,duration_s) values($1,1,'strength_training','Kraft',$2,3600),($1,2,'running','Nacht',$3,600)", [A.id, day + " 23:59:30", next + " 00:00:00"]);
await admin.query("insert into public.garmin_daily(user_id,day,sleep_seconds,bb_max) values($1,$2,25200,80)", [A.id, day]);
const get = async (path) => { const r = await api(path, { jwt: A.jwt }); assert.equal(r.status, 200, path + " " + (await r.clone().text())); return r.json(); };
await get(`/rest/v1/food_log?select=${sel.food_log}&day=eq.${day}&order=id`);
await get(`/rest/v1/food_goals?select=${sel.food_goals}&limit=1`);
await get(`/rest/v1/body_measurements?select=${sel.body_measurements}&day=gte.${day}`);
await get(`/rest/v1/planned_sessions?select=${sel.planned_sessions}&day=eq.${day}`);
assert.ok((await api(`/rest/v1/garmin_activities?select=name,type_key,duration_s,pilot:day`, { jwt: A.jwt })).status >= 400); // alter Alias bleibt abgelehnt
const act = await get(`/rest/v1/garmin_activities?select=${sel.garmin_activities}&start_local=gte.${day}T00:00:00&start_local=lt.${next}T00:00:00`);
assert.deepEqual(act.map((x) => x.name), ["Kraft"]); // 23:59:30 zählt, 00:00:00 des Folgetags nicht
assert.equal((await get(`/rest/v1/garmin_daily?select=${sel.garmin_daily}&day=eq.${day}`))[0].bb_max, 80);

// --- Fotoschätzung: echte Auth, Zustimmung, Quote, begrenzter Strom, Decoder
const origin = "https://staging.invalid";
let upstream = 0, seen = "";
const photo = mealPhoto({
  origin, key: "synthetischer-schluessel", model: "mock", readMs: 500,
  authorizeAndCharge: supabaseAuth({ apiUrl: env.API_URL, anonKey: env.ANON_KEY }),
  cleanJPEG,
  send: async (_u, o) => { upstream++; seen = o.body; return Response.json({ content: [{ text: JSON.stringify({ kcal: 420, protein: 20, uncertain: false, extra: 1 }) }] }); },
});
const px = Buffer.alloc(32 * 32 * 4, 200);
const img = jpegjs.encode({ data: px, width: 32, height: 32 }, 90).data;
const meta = Buffer.from("Exif\0\0GPSLat=48.1xx");
const exif = Buffer.concat([img.subarray(0, 2), Buffer.from([0xff, 0xe1, (meta.length + 2) >> 8, (meta.length + 2) & 255]), meta, img.subarray(2)]);
const ph = (jwt, body, headers = {}) => { const t = typeof body === "string" ? body : JSON.stringify(body); return photo(new Request(origin, { method: "POST", body: t, headers: { origin, authorization: jwt ? "Bearer " + jwt : "", "content-length": String(Buffer.byteLength(t)), ...headers } })); };
const good = { consent: true, jpeg: exif.toString("base64") };
assert.equal((await ph(A.jwt, good)).status, 403); // ohne serverseitige Zustimmung
assert.equal((await rpc(A, [], null)).status, 204);
assert.equal((await api("/rest/v1/rpc/pilot_photo_optin", { method: "POST", jwt: A.jwt, body: { allow: true } })).status, 204);
assert.equal((await ph(null, good)).status, 403);
assert.equal((await ph("a.b.c", good)).status, 403);
assert.equal((await ph(forge({ sub: A.id, role: "authenticated", aud: "authenticated", exp: now + 600 }, "falsch-falsch-falsch-falsch-falsch!!"), good)).status, 403);
assert.equal((await ph(A.jwt, { ...good, extra: 1 })).status, 403);
assert.equal((await ph(A.jwt, { ...good, jpeg: Buffer.from("kein bild").toString("base64") })).status, 403);
assert.equal(upstream, 0);
const res = await ph(A.jwt, good);
assert.equal(res.status, 200);
assert.deepEqual(await res.json(), { kcal: 420, protein: 20, uncertain: false });
assert.equal(upstream, 1);
assert.ok(!Buffer.from(JSON.parse(seen).messages[0].content[0].source.data, "base64").includes("GPSLat")); // Metadaten entfernt
assert.ok(!seen.includes(A.id) && !seen.toLowerCase().includes("weight")); // kein Konto-/Gesundheitskontext nach außen
// Strom: riesiger Körper wird abgebrochen
assert.equal((await ph(A.jwt, "x".repeat(1_300_000))).status, 403);
// Quote 20 am Tag (4 schon verbraucht, auch fehlerhafte Anfragen zählen)
let okc = 0; for (let i = 0; i < 25; i++) okc += (await ph(A.jwt, good)).status === 200 ? 1 : 0;
assert.equal(okc, 16);
assert.equal((await api("/rest/v1/rpc/pilot_photo_optin", { method: "POST", jwt: A.jwt, body: { allow: false } })).status, 204);
assert.equal((await ph(A.jwt, good)).status, 403);
const status = await (await api("/rest/v1/rpc/pilot_status", { method: "POST", jwt: A.jwt, body: {} })).json();
assert.equal(status.photo, false);

// --- Rate-Limit mit realer Gateway-Rolle (30 je Minute je Zugang)
const raw4 = randomBytes(32).toString("hex");
const C = await user();
assert.equal((await rpc(C, ["food.read"], hash(raw4))).status, 204);
const limited = [];
for (let i = 0; i < 32; i++) {
  const t = JSON.stringify(cmd("food.read"));
  limited.push((await gateway(gw, async () => true)(new Request("https://x.invalid", { method: "POST", body: t, headers: { "content-type": "application/json", "content-length": String(Buffer.byteLength(t)), authorization: "Bearer hc1_" + raw4 } }))).status);
}
assert.equal(limited.filter((x) => x === 200).length, 30);
assert.deepEqual(limited.slice(30), [403, 403]);
// Wer darf pilot_command ausführen? Nur die Gateway-Rolle (Senderklasse), nicht anon und nicht authenticated
const roles = (await admin.query("select r.rolname from pg_roles r where has_function_privilege(r.rolname,'public.pilot_command(text,jsonb)','execute') and not r.rolsuper and r.rolname not in ('supabase_admin','postgres') order by 1")).rows.map((x) => x.rolname);
assert.ok(roles.includes("pilot_gateway") && !roles.includes("anon") && !roles.includes("authenticated"), JSON.stringify(roles));
await rpc(C, [], null);

// --- Foto-Handler in der lokalen Edge Runtime (nur wenn EDGE_URL gesetzt ist)
if (env.EDGE_URL) {
  assert.ok(local(env.EDGE_URL));
  const D = await user(); // frisches Konto: Tagesquote von A ist verbraucht
  const edgeOrigin = "https://staging.invalid";
  const e = (jwt, body, o = edgeOrigin) => fetch(env.EDGE_URL, { method: "POST", headers: { origin: o, ...(jwt ? { authorization: "Bearer " + jwt } : {}), "content-type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });
  await api("/rest/v1/rpc/pilot_photo_optin", { method: "POST", jwt: D.jwt, body: { allow: false } });
  assert.equal((await e(D.jwt, good)).status, 403); // Zustimmung aus
  await api("/rest/v1/rpc/pilot_photo_optin", { method: "POST", jwt: D.jwt, body: { allow: true } });
  assert.equal((await e(null, good)).status, 403);
  assert.equal((await e(D.jwt.slice(0, -3) + "AAA", good)).status, 403);
  assert.equal((await e(D.jwt, good, "https://evil.invalid")).status, 403);
  assert.equal((await e(D.jwt, { ...good, extra: 1 })).status, 403);
  assert.equal((await e(D.jwt, "x".repeat(1_300_000))).status, 403);
  assert.equal((await e(D.jwt, { consent: true, jpeg: Buffer.from("kein bild").toString("base64") })).status, 403);
  assert.equal(edgeUpstream.length, 0);
  const er = await e(D.jwt, good);
  assert.equal(er.status, 200);
  assert.deepEqual(await er.json(), { kcal: 333, protein: 22, uncertain: false });
  assert.equal(edgeUpstream.length, 1);
  assert.equal(edgeUpstream[0].key, "synthetischer-schluessel");
  const sentImg = Buffer.from(JSON.parse(edgeUpstream[0].body).messages[0].content[0].source.data, "base64");
  assert.ok(!sentImg.includes("GPSLat") && jpegjs.decode(sentImg).width === 32);
  assert.ok(!edgeUpstream[0].body.includes(D.id));
  console.log("Edge runtime photo handler passed");
}

// --- Foto-Widerruf gegen parallele Abbuchungen: nach dem Widerruf geht nichts mehr durch
{
  const E = await user();
  const optin = (allow) => api("/rest/v1/rpc/pilot_photo_optin", { method: "POST", jwt: E.jwt, body: { allow } });
  const charge = async () => (await (await api("/rest/v1/rpc/pilot_photo_charge", { method: "POST", jwt: E.jwt, body: {} })).json()) === true;
  assert.equal((await optin(true)).status, 204);
  const [, ...inflight] = await Promise.all([optin(false), ...Array.from({ length: 10 }, charge)]);
  assert.ok(inflight.length === 10); // laufende Anfragen dürfen noch durchgehen (Egress, der schon begann), dokumentiert
  for (let i = 0; i < 5; i++) assert.equal(await charge(), false);
  assert.equal((await optin(true)).status, 204);
  assert.equal(await charge(), true);
  await admin.query("insert into pilot_private.photo_optin values($1,true) on conflict(owner_id) do update set enabled=true", [E.id]);
  globalThis.photoUser = E;
}

// --- Wiederherstellungsprobe im lokalen Stack: Dump der laufenden Datenbank in eine frische Datenbank
if (env.RESTORE_CONTAINER) {
  assert.match(env.RESTORE_CONTAINER, /^supabase_db_[\w-]+$/);
  const sh = (c) => execSync(c, { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
  await rpc(A, ["food.read"], hash(raw));
  const meals = Number((await admin.query("select count(*) c from public.food_log")).rows[0].c);
  const sum = Number((await admin.query("select coalesce(sum(kcal),0) s from public.food_log")).rows[0].s);
  const receipts = Number((await admin.query("select count(*) c from pilot_private.receipts")).rows[0].c);
  assert.ok(meals > 0 && receipts > 0);
  const c = env.RESTORE_CONTAINER;
  sh(`docker exec ${c} pg_dump -U postgres -Fc -n public -n pilot_private -n auth -f /tmp/probe.dump postgres`);
  await admin.query("drop database if exists restore_probe");
  await admin.query("create database restore_probe template template0");
  const res = spawnSync("docker", ["exec", c, "pg_restore", "-U", "postgres", "-d", "restore_probe", "/tmp/probe.dump"], { encoding: "utf8" });
  // Erlaubt sind ausschließlich Fehler, weil der Stack-Benutzer die Supabase-Eigentümerrolle nicht annehmen darf
  const blocks = (res.stderr ?? "").split(/\npg_restore: /).map((x) => x.trim()).filter((x) => x.startsWith("error:"));
  const erlaubt = [
    (x) => /must be able to SET ROLE "supabase_\w+"/.test(x), // Eigentümerwechsel auf Supabase-Rollen
    (x) => /permission denied to change default privileges/.test(x) && /ALTER DEFAULT PRIVILEGES FOR ROLE supabase_\w+/.test(x),
    (x) => /schema "public" already exists/.test(x) && /Command was: CREATE SCHEMA public;/.test(x), // Schema gibt es in der neuen Datenbank schon
  ];
  const unexpected = blocks.filter((x) => !erlaubt.some((f) => f(x)));
  assert.deepEqual(unexpected.map((x) => x.slice(0, 300)), [], "unerwartete pg_restore-Fehler");
  console.log("pg_restore: " + blocks.length + " erwartete Eigentümer-Fehler, 0 unerwartete");
  const r = new pg.Client({ connectionString: env.DB_URL.replace(/\/postgres$/, "/restore_probe") });
  await r.connect();
  // Vollständiger Abgleich: Tabellen, Zeilen, RLS, Richtlinien, Rechte der Gateway-Rolle, Konten
  const inventory = async (client) => {
    const tables = (await client.query("select n.nspname s, c.relname t, c.relrowsecurity rls from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r' and n.nspname in ('public','pilot_private','auth') order by 1,2")).rows;
    const counts = {};
    for (const x of tables) counts[x.s + "." + x.t] = Number((await client.query(`select count(*) c from "${x.s}"."${x.t}"`)).rows[0].c);
    const policies = (await client.query("select schemaname,tablename,policyname,cmd,roles::text r from pg_policies where schemaname in ('public','pilot_private') order by 1,2,3")).rows;
    const fn = (await client.query("select p.proname, has_function_privilege('pilot_gateway',p.oid,'execute') g, has_function_privilege('authenticated',p.oid,'execute') a, has_function_privilege('anon',p.oid,'execute') n from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname in ('public','pilot_private') and p.proname like 'pilot\\_%' order by 1")).rows;
    const tbl = (await client.query("select table_name, privilege_type from information_schema.role_table_grants where grantee='pilot_gateway' order by 1,2")).rows;
    return { tables, counts, policies, fn, tbl };
  };
  const src = await inventory(admin), dst = await inventory(r);
  assert.ok(Object.keys(src.counts).length > 20);
  assert.deepEqual(dst.tables, src.tables);
  assert.deepEqual(dst.counts, src.counts);
  assert.deepEqual(dst.policies, src.policies);
  assert.deepEqual(dst.fn, src.fn);
  assert.deepEqual(dst.tbl, src.tbl);
  assert.equal(Number((await r.query("select count(*) c from pilot_private.photo_optin")).rows[0].c) > 0, true);
  assert.equal(Number((await r.query("select count(*) c from public.food_log")).rows[0].c), meals);
  assert.equal(Number((await r.query("select coalesce(sum(kcal),0) s from public.food_log")).rows[0].s), sum);
  assert.equal(Number((await r.query("select count(*) c from pilot_private.receipts")).rows[0].c), receipts);
  assert.equal((await r.query("select relrowsecurity from pg_class where oid='public.food_log'::regclass")).rows[0].relrowsecurity, true); // RLS bleibt
  assert.ok((await r.query("select count(*) c from pg_policies where tablename='food_log'")).rows[0].c > 0);
  assert.equal(Number((await r.query("select count(*) c from pilot_private.access")).rows[0].c) > 0, true); // vor der Bereinigung noch Freigaben
  await r.query("select pilot_private.after_restore()");
  assert.equal(Number((await r.query("select count(*) c from pilot_private.access")).rows[0].c), 0);
  assert.equal(Number((await r.query("select count(*) c from pilot_private.photo_optin")).rows[0].c), 0); // Einwilligungen verworfen
  await r.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ sub: globalThis.photoUser.id, role: "authenticated" })]);
  await r.query("set role authenticated");
  assert.equal((await r.query("select public.pilot_photo_charge() r")).rows[0].r, false); // neue Zustimmung nötig
  await r.query("reset role");
  await r.end();
  const g2 = new pg.Client({ connectionString: gwUrl.replace(/\/postgres$/, "/restore_probe") });
  await g2.connect();
  const t = JSON.stringify(cmd("food.read"));
  assert.equal((await gateway(g2, async () => true)(new Request("https://x.invalid", { method: "POST", body: t, headers: { "content-type": "application/json", "content-length": String(Buffer.byteLength(t)), authorization: "Bearer hc1_" + raw } }))).status, 403); // alte Tokens tot
  await g2.end();
  await admin.query("drop database restore_probe");
  console.log("Restore probe in local stack passed");
}
await gw.end(); await admin.end();
console.log("Local Supabase stack passed");
process.exit(0);
