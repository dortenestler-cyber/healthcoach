import { PGlite } from "@electric-sql/pglite";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gateway } from "./gateway.mjs";
const db = new PGlite();
const a = randomUUID(),
  b = randomUUID();
await db.exec(`create role authenticated; create role anon;
create schema auth; create table auth.users(id uuid primary key);
grant usage on schema auth to authenticated;
create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
insert into auth.users values ('${a}'),('${b}');
create table body_measurements(user_id uuid, day date, weight_kg numeric, waist_cm numeric,primary key(user_id,day));
create table planned_sessions(user_id uuid, day date,sport text,status text default 'geplant',note text);
insert into body_measurements values('${a}',current_date,null,1),('${b}',current_date,2,null);`);
for (const f of ["01-food", "02-bridge"])
  await db.exec(readFileSync(new URL(f + ".sql", import.meta.url), "utf8"));
const secret = () => randomBytes(32).toString("hex");
const key = secret();
async function grant(scopes, k = key) {
  await db.exec(`reset role; set role authenticated; set test.uid='${a}'`);
  await db.query("select pilot_access($1,$2)", [
    scopes,
    createHash("sha256").update(k).digest("hex"),
  ]);
  await db.exec("reset role; set role pilot_gateway");
}
const send = async (cmd, k = key, headers = {}) => {
  const body = JSON.stringify(cmd);
  return gateway(
    db,
    async () => true,
  )(
    new Request("https://example.invalid", {
      method: "POST",
      body,
      headers: {
        "content-type": "application/json",
        "content-length": String(Buffer.byteLength(body)),
        authorization: k ? "Bearer hc1_" + k : "",
        ...headers,
      },
    }),
  );
};
const command = (op) => ({
  op,
  id: randomUUID(),
  day: new Date().toISOString().slice(0, 10),
});
const food = { ...command("food.write"), kcal: 123, protein: 7 };
await grant(["food.write"]);
assert.equal((await send(food, null)).status, 401);
assert.equal((await send(food, secret())).status, 403);
assert.equal(
  (await send(food, key, { origin: "https://example.invalid" })).status,
  403,
);
for (const cmd of [
  { ...food, user_id: b },
  { ...food, kcal: "' OR true" },
  command("food.read"),
  command("weight.read"),
])
  assert.equal((await send(cmd)).status, 403);
for (let i = 0; i < 2; i++) assert.equal((await send(food)).status, 200);
assert.equal((await send({ ...food, kcal: 1 })).status, 403);
await assert.rejects(db.query("select * from food_log"));
await db.exec(`reset role; set role authenticated; set test.uid='${b}'`);
assert.equal((await db.query("select * from food_log")).rows.length, 0);
await assert.rejects(
  db.query(
    "insert into food_log(user_id,day,kcal,protein) values($1,current_date,1,1)",
    [a],
  ),
);
await assert.rejects(db.query("select pilot_command(null,null)"));
await grant([
  "food.read",
  "weight.write",
  "weight.read",
  "training.write",
  "training.read",
]);
assert.equal((await (await send(command("food.read"))).json()).data.kcal, 123);
assert.equal((await send({ ...command("weight.write"), kg: 3 })).status, 200);
const weights = (await (await send(command("weight.read"))).json()).data;
assert.equal(weights.length, 1);
assert.equal(weights[0].kg, 3);
assert.equal((await send({ ...command("weight.write"), kg: 4 })).status, 403); // gleicher Tag: kein Überschreiben
assert.equal((await (await send(command("weight.read"))).json()).data[0].kg, 3);
assert.equal(
  (await send({ ...command("training.write"), sport: "karate" })).status,
  200,
);
assert.deepEqual((await (await send(command("training.read"))).json()).data, [
  { sport: "karate", status: "geplant" },
]);
await db.exec(
  "reset role; update pilot_private.access set expires=now()-interval '1 hour';set role pilot_gateway",
);
assert.equal((await send(command("food.read"))).status, 403);
await grant(["food.read"], secret());
assert.equal((await send(command("food.read"))).status, 403);
await grant(["food.read"]);
await db.exec(
  "reset role; update pilot_private.access set hits=30,bucket=date_trunc('minute',now());set role pilot_gateway",
);
assert.equal((await send(command("food.read"))).status, 403);
await db.exec("reset role;update pilot_private.access set hits=0");
await grant([]);
assert.equal((await send(command("food.read"))).status, 403);
await db.exec("reset role");
assert.equal(
  Number(
    (
      await db.query(
        "select waist_cm from body_measurements where user_id=$1",
        [a],
      )
    ).rows[0].waist_cm,
  ),
  1,
);
// Photo opt-in and quota
await db.exec(`reset role; set role authenticated; set test.uid='${a}'`);
assert.equal((await db.query("select pilot_photo_charge() r")).rows[0].r, false); // ohne Zustimmung
await db.query("select pilot_photo_optin(true)");
let okCharges = 0;
for (let i = 0; i < 22; i++) okCharges += (await db.query("select pilot_photo_charge() r")).rows[0].r ? 1 : 0;
assert.equal(okCharges, 20);
await db.query("select pilot_photo_optin(false)");
assert.equal((await db.query("select pilot_photo_charge() r")).rows[0].r, false);
const st = (await db.query("select pilot_status() s")).rows[0].s;
assert.equal(st.photo, false);
assert.ok(!JSON.stringify(st).includes("fingerprint"));
await db.exec(`set test.uid='${b}'`);
assert.equal((await db.query("select pilot_photo_charge() r")).rows[0].r, false); // anderes Konto
await db.exec("reset role");
// Race: parallel identical and conflicting retries create exactly one write
await grant(["food.write", "food.read"]);
const raceCmd = { ...command("food.write"), kcal: 50, protein: 5 };
const raced = await Promise.all([send(raceCmd), send(raceCmd), send({ ...raceCmd, kcal: 51 })]);
assert.equal(raced.filter((r) => r.status === 200).length, 2);
await db.exec("reset role");
assert.equal(Number((await db.query("select count(*) c from food_log where kcal in (50,51)")).rows[0].c), 1);
// Retention: old receipts are purged on the next command
await db.exec("update pilot_private.receipts set created_at=now()-interval '40 days'");
await db.exec("set role pilot_gateway");
assert.equal((await send(command("food.read"))).status, 200);
await db.exec("reset role");
assert.equal(Number((await db.query("select count(*) c from pilot_private.receipts where created_at<now()-interval '31 days'")).rows[0].c), 0);
// Per-meal correction/delete by owner only, upsert is idempotent, goal floors enforced
await db.exec(`set role authenticated; set test.uid='${a}'`);
const mealId = randomUUID();
for (let i = 0; i < 2; i++)
  await db.query("insert into food_log(id,day,kcal,protein,source) values($1,current_date,300,10,'foto') on conflict(user_id,id) do update set kcal=excluded.kcal", [mealId]);
assert.equal((await db.query("select * from food_log where id=$1", [mealId])).rows.length, 1);
await assert.rejects(db.query("insert into food_log(day,kcal,protein,source) values(current_date,1,1,'x')"));
await assert.rejects(db.query("insert into food_goals(kcal,protein) values(900,100)"));
await assert.rejects(db.query("insert into food_goals(kcal,protein) values(1800,20)"));
await db.exec(`set test.uid='${b}'`);
await db.query("delete from food_log where id=$1", [mealId]);
await db.exec(`set test.uid='${a}'`);
assert.equal((await db.query("select * from food_log where id=$1", [mealId])).rows.length, 1);
await db.query("delete from food_log where id=$1", [mealId]);
assert.equal((await db.query("select * from food_log where id=$1", [mealId])).rows.length, 0);
await db.exec("reset role");
console.log("Pilot isolation and commands passed");
await db.close();
import { mealPhoto } from "./meal-photo.mjs";
const origin = "https://example.invalid";
let sent = 0;
const handler = mealPhoto({
  origin,
  key: secret(),
  model: "mock",
  authorizeAndCharge: async (h) => !!h,
  cleanJPEG: async () => "sanitized",
  send: async (url, options) => {
    sent++;
    assert.ok(options.body.includes("sanitized"));
    assert.ok(!options.body.includes("original"));
    return Response.json({
      content: [
        {
          text: JSON.stringify({
            kcal: 1,
            protein: 0,
            uncertain: true,
            extra: "omit",
          }),
        },
      ],
    });
  },
});
const photoRequest = (data, authorization = "mock") => {
  const body = JSON.stringify(data);
  return handler(
    new Request(origin, {
      method: "POST",
      headers: { origin, authorization, "content-length": String(body.length) },
      body,
    }),
  );
};
const sample = { consent: true, jpeg: "original" };
assert.equal((await photoRequest({ ...sample, consent: false })).status, 403);
assert.equal((await photoRequest({ ...sample, context: "x" })).status, 403);
assert.equal((await photoRequest(sample, "")).status, 403);
assert.equal((await photoRequest({ ...sample, jpeg: "x".repeat(1100001) })).status, 403);
assert.equal(sent, 0);
assert.deepEqual(await (await photoRequest(sample)).json(), {
  kcal: 1,
  protein: 0,
  uncertain: true,
});
assert.equal(sent, 1);
import { cleanJPEG } from "./jpeg.mjs";
import jpegjs from "jpeg-js";
const pixels = (w, h) => { const d = Buffer.alloc(w * h * 4); for (let k = 0; k < d.length; k += 4) { d[k] = (k / 4) % 251; d[k + 1] = (k / 8) % 241; d[k + 2] = 90; d[k + 3] = 255; } return d; };
const real = (w, h) => jpegjs.encode({ data: pixels(w, h), width: w, height: h }, 90).data;
const seg = (m, d) => Buffer.concat([Buffer.from([0xff, m, (d.length + 2) >> 8, (d.length + 2) & 255]), d]);
const withMeta = (b, ...segs) => Buffer.concat([b.subarray(0, 2), ...segs, b.subarray(2)]);
const dirty = withMeta(real(64, 48), seg(0xe1, Buffer.from("Exif\0\0GPSLatitude=48.1 Make=Phone")), seg(0xfe, Buffer.from("comment secret")), seg(0xe2, Buffer.from("ICC_PROFILE")));
assert.ok(dirty.includes("GPSLatitude"));
const cleanedB64 = cleanJPEG(dirty.toString("base64"));
const cleaned = Buffer.from(cleanedB64, "base64");
assert.ok(!cleaned.includes("GPSLatitude") && !cleaned.includes("secret") && !cleaned.includes("ICC_PROFILE") && !cleaned.includes("Phone"));
const back = jpegjs.decode(cleaned); // Ergebnis ist ein gültiges, decodierbares Bild gleicher Größe
assert.equal(back.width, 64); assert.equal(back.height, 48);
assert.equal(cleanJPEG(real(3000, 3000).toString("base64")), null); // Pixelgrenze vor dem Decodieren
assert.equal(cleanJPEG(Buffer.alloc(900000, 1).toString("base64")), null);
assert.equal(cleanJPEG(Buffer.from("GIF89a....").toString("base64")), null);
const ok = real(64, 48);
assert.equal(cleanJPEG(ok.subarray(0, ok.length - 2).toString("base64")), null); // abgeschnitten
assert.equal(cleanJPEG(Buffer.concat([ok, Buffer.from("<script>trailing</script>")]).toString("base64")), null); // Anhang (Polyglot)
assert.equal(cleanJPEG(Buffer.concat([ok, ok]).toString("base64")), null); // zwei Bilder
const damaged = Buffer.from(ok); damaged.fill(0x13, 400, 600);
const dres = cleanJPEG(damaged.toString("base64"));
assert.ok(dres === null || jpegjs.decode(Buffer.from(dres, "base64")).width === 64); // nie ein kaputtes Ergebnis
assert.equal(cleanJPEG("not base64!"), null);
assert.equal(cleanJPEG(""), null);
console.log("Photo boundary passed");
