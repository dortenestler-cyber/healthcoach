// Echter HTTP-Server mit Gateway (Sockets), und Sicherung/Wiederherstellung mit PGlite.
import { PGlite } from "@electric-sql/pglite";
import { createServer, request as httpRequest } from "node:http";
import { Readable } from "node:stream";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gateway } from "./gateway.mjs";
const sql = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const a = randomUUID();
const setup = `create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key);
grant usage on schema auth to authenticated;
create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
insert into auth.users values ('${a}');
create table body_measurements(user_id uuid, day date, weight_kg numeric, waist_cm numeric,primary key(user_id,day));
create table planned_sessions(user_id uuid, day date,sport text,status text default 'geplant',note text);`;
let db = new PGlite();
await db.exec(setup);
for (const f of ["01-food.sql", "02-bridge.sql"]) await db.exec(sql(f));
const raw = randomBytes(32).toString("hex");
await db.exec(`set role authenticated; set test.uid='${a}'`);
await db.query("select pilot_access($1,$2)", [["food.write", "food.read"], createHash("sha256").update(raw).digest("hex")]);
await db.query("select pilot_photo_optin(true)");
assert.equal((await db.query("select pilot_photo_charge() r")).rows[0].r, true);
await db.exec("reset role; set role pilot_gateway");
let allowed = 0;
const handlerFor = (database) => gateway(database, async () => ++allowed <= 40, { readMs: 400 });
let consumed = 0;
function serve(handle) {
  return new Promise((res) => {
    const srv = createServer(async (req, rsp) => {
      // Adapter ohne Puffern: der Körper wird als Strom an das Gateway gereicht
      const body = ["GET", "HEAD"].includes(req.method) ? undefined : Readable.toWeb(req.pipe(new (await import("node:stream")).Transform({ transform(c, _e, cb) { consumed += c.length; cb(null, c); } })));
      const r = await handle(new Request("http://x.invalid/", { method: req.method, headers: req.headers, body, duplex: "half" }));
      rsp.writeHead(r.status, { ...Object.fromEntries(r.headers), connection: "close" });
      rsp.end(await r.text());
    });
    srv.headersTimeout = 2000; srv.requestTimeout = 5000;
    srv.listen(0, "127.0.0.1", () => res(srv));
  });
}
const post = (port, body, headers = {}, chunked = false) =>
  new Promise((res) => {
    const b = Buffer.from(body);
    const h = { "content-type": "application/json", authorization: "Bearer hc1_" + raw, ...headers };
    if (!chunked) h["content-length"] = b.length;
    else h["transfer-encoding"] = "chunked";
    const q = httpRequest({ port, host: "127.0.0.1", method: "POST", headers: h }, (r) => { let t = ""; r.on("data", (d) => (t += d)); r.on("end", () => res({ status: r.statusCode, text: t, cc: r.headers["cache-control"] })); });
    q.on("error", () => res({ status: 0, text: "" }));
    if (chunked) q.write(b);
    q.end(chunked ? undefined : b);
  });
let srv = await serve(handlerFor(db));
let port = srv.address().port;
const day = new Date().toISOString().slice(0, 10);
const cmd = (x) => JSON.stringify({ op: "food.write", id: randomUUID(), day, kcal: 400, protein: 20, ...x });
const first = cmd({});
let r = await post(port, first);
assert.equal(r.status, 200); assert.equal(r.cc, "no-store");
assert.equal((await post(port, first)).status, 200); // verlorene Antwort: gleiche Wiederholung
assert.equal((await post(port, cmd({ id: JSON.parse(first).id, kcal: 401 }))).status, 403);
assert.equal((await post(port, cmd({}), { authorization: "Bearer " + raw })).status, 401); // falsches Schema
assert.equal((await post(port, cmd({}), { authorization: "Bearer hc1_" + "0".repeat(64) })).status, 403);
assert.equal((await post(port, cmd({}), { authorization: "Bearer hc1_" + raw.toUpperCase() })).status, 401);
assert.equal((await post(port, cmd({ pad: "x".repeat(2000) }))).status, 400); // Größenlimit
assert.equal((await post(port, cmd({}), {}, true)).status, 400); // ohne Content-Length
assert.equal((await post(port, cmd({}), { "content-type": "text/plain" })).status, 403);
assert.equal((await post(port, cmd({}), { origin: "https://evil.invalid" })).status, 403);
assert.equal((await post(port, "{not json")).status, 400);
// Riesiger Körper ohne Content-Length: Gateway antwortet, bevor mehr als ein Bruchteil gelesen wurde
consumed = 0;
const big = await new Promise((resolve) => {
  const q = httpRequest({ port, host: "127.0.0.1", method: "POST", headers: { "content-type": "application/json", authorization: "Bearer hc1_" + raw, "transfer-encoding": "chunked" } }, (r) => { r.resume(); resolve(r.statusCode); });
  q.on("error", () => resolve(0));
  q.write(Buffer.alloc(64 * 1024, 120));
  setTimeout(() => { q.write(Buffer.alloc(5 * 1024 * 1024, 120)); q.end(); }, 100);
});
assert.ok(big === 400 || big === 0);
assert.ok(consumed < 1024 * 1024, "gelesen: " + consumed);
// Langsamer Sender (Content-Length 500, nur 10 Bytes): Zeitlimit
const slow = await new Promise((resolve) => {
  const q = httpRequest({ port, host: "127.0.0.1", method: "POST", headers: { "content-type": "application/json", authorization: "Bearer hc1_" + raw, "content-length": "500" } }, (r) => { r.resume(); resolve(r.statusCode); });
  q.on("error", () => resolve(0));
  q.write("0123456789");
});
assert.equal(slow, 400);
allowed = 11;
for (let i = 0; i < 29; i++) await post(port, cmd({})); // Eingangs-Quote greift (40)
assert.equal((await post(port, cmd({}))).status, 403);
const q = async (database) => Number((await database.query("select coalesce(sum(kcal),0) s from food_log")).rows[0].s);
await db.exec("reset role");
const before = await q(db);
assert.ok(before >= 400);

// Sicherung -> isolierte Wiederherstellung ohne aktive Freigaben
const dump = await db.dumpDataDir("none");
await db.close(); srv.close();
const restored = new PGlite({ loadDataDir: dump });
await restored.waitReady;
assert.equal(await q(restored), before); // Summen identisch
assert.equal(Number((await restored.query("select count(*) c from pilot_private.receipts")).rows[0].c) > 0, true);
await restored.exec("select pilot_private.after_restore()");
assert.equal(Number((await restored.query("select count(*) c from pilot_private.access")).rows[0].c), 0); // alle Tokens verworfen
assert.equal(Number((await restored.query("select count(*) c from pilot_private.photo_optin")).rows[0].c), 0); // Foto-Einwilligungen verworfen
await restored.exec(`set role authenticated; set test.uid='${a}'`);
assert.equal((await restored.query("select pilot_photo_charge() r")).rows[0].r, false); // neue Zustimmung nötig
await restored.exec("reset role");
allowed = 0;
await restored.exec("set role pilot_gateway");
srv = await serve(handlerFor(restored)); port = srv.address().port;
assert.equal((await post(port, first)).status, 403); // alter Token tot, auch für alte Vorgänge
await restored.exec(`reset role; set role authenticated; set test.uid='${a}'`);
const raw2 = randomBytes(32).toString("hex");
await restored.query("select pilot_access($1,$2)", [["food.write"], createHash("sha256").update(raw2).digest("hex")]);
await restored.exec("reset role; set role pilot_gateway");
assert.equal((await post(port, first, { authorization: "Bearer hc1_" + raw2 })).status, 200); // Empfang bekannt: keine Doppelbuchung
await restored.exec("reset role");
assert.equal(await q(restored), before);
// RLS bleibt nach Wiederherstellung
await restored.exec(`set role authenticated; set test.uid='${randomUUID()}'`);
await assert.rejects(restored.query("insert into food_log(user_id,day,kcal,protein) values($1,current_date,1,1)", [a]));
await restored.exec("reset role");
srv.close(); await restored.close();
console.log("HTTP gateway and restore passed");
