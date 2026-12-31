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
assert.equal(sent, 0);
assert.deepEqual(await (await photoRequest(sample)).json(), {
  kcal: 1,
  protein: 0,
  uncertain: true,
});
assert.equal(sent, 1);
console.log("Photo boundary passed");
