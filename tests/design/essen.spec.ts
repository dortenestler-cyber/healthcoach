import { test, expect } from "@playwright/test";
import { vorbereiten } from "./mock";
import { Db } from "./db";
import { readFileSync } from "node:fs";
const selects = JSON.parse(readFileSync("tests/pilot/selects.json", "utf8"));
const status = (photo: boolean, scopes: string[] | null = null) => (r: import("@playwright/test").Route) =>
  r.fulfill({ json: { photo, scopes, expires: scopes ? "2026-12-13T10:00:00Z" : null } });
test("Heute · lokal schätzen, korrigieren und nach Verbindungsfehler speichern", async ({
  page,
}) => {
  const db = new Db();
  await vorbereiten(page, db);
  await page.goto("/");
  await page.getByText("Essen & Wochencheck").click();
  await expect(page.getByText("Tagesziele einstellen")).toBeVisible();
  await page.getByPlaceholder(/Skyr/).fill("200 g Skyr und 30 g Haferflocken");
  await expect(page.getByText(/Grobe Schätzung/)).toBeVisible();
  const kcal = page.getByLabel("Kalorien (kcal)").last();
  await expect(kcal).toHaveValue("237");
  await kcal.fill("240");
  await page.route("**/food_log?*", (r) => r.abort(), { times: 1 });
  await page.getByText("Mahlzeit speichern").click();
  await expect(page.getByText(/Speichern unbestätigt/)).toBeVisible();
  await page.getByText("Mahlzeit speichern").click();
  await expect(page.getByText("240 kcal", { exact: true })).toBeVisible();
  expect(db.rows("food_log")).toHaveLength(1);
  expect(Object.keys(db.rows("food_log")[0]).sort()).toEqual([
    "day",
    "id",
    "kcal",
    "portion",
    "protein",
    "source",
  ]);
  expect(db.rows("food_log")[0].source).toBe("manuell"); // Wert korrigiert
  await expect(page.getByText(/selbst eingetragen/).first()).toBeVisible();
  const before = db.rows("food_log")[0].id;
  await page.getByRole("button", { name: "Bearbeiten" }).click();
  await page.getByLabel("Protein (g)").last().fill("30");
  await page.getByLabel("Protein (g)").last().press("Enter");
  await expect(page.getByText("30 g Protein")).toBeVisible();
  expect(db.rows("food_log")).toHaveLength(1);
  expect(db.rows("food_log")[0].id).toBe(before);
  await page.getByRole("button", { name: "Löschen" }).click();
  await page.getByRole("button", { name: "Wirklich löschen" }).click();
  await expect(page.getByText("Mahlzeit gelöscht")).toBeVisible();
  expect(db.rows("food_log")).toHaveLength(0);
  await page.getByText("Kraft sinkt").click();
  await expect(page.getByText(/Etwas mehr essen/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("Foto bleibt bis zur Zustimmung lokal", async ({ page }) => {
  await vorbereiten(page);
  let calls = 0;
  await page.route("**/functions/v1/meal-photo", (r) => {
    calls++;
    expect(Object.keys(r.request().postDataJSON()).sort()).toEqual([
      "consent",
      "jpeg",
    ]);
    return r.fulfill({ json: { kcal: 300, protein: 10, uncertain: true } });
  });
  await page.route("**/rpc/pilot_status", status(true));
  await page.goto("/essen");
  await page.getByText("Foto aufnehmen").click();
  const image = await page.evaluate(
    () => document.createElement("canvas").toDataURL().split(",")[1],
  );
  await page.getByLabel("Essensfoto").setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(image, "base64"),
  });
  await expect(page.getByAltText("Lokale Vorschau")).toBeVisible();
  expect(calls).toBe(0);
  await page.getByText(/Dieses Foto einmal/).click();
  await expect(page.getByText(/Portion unklar/)).toBeVisible();
  expect(calls).toBe(1);
});

test("Wochenvergleich, Tagesziele und minimale Freigabe", async ({ page }) => {
  const db = new Db({
    body_measurements: Array.from({ length: 12 }, (_, i) => ({
      day: "2026-12-" + String(i + 1).padStart(2, "0"),
      weight_kg: i < 5 ? 2 : 1,
    })),
    planned_sessions: [
      { day: "2026-12-12", sport: "karate", status: "geplant" },
    ],
  });
  await vorbereiten(page, db);
  let changes = 0;
  await page.route("**/rpc/pilot_access", (route) => {
    const data = route.request().postDataJSON();
    expect(Object.keys(data).sort()).toEqual(["scopes", "verifier"]);
    expect(data.scopes).toEqual(changes === 0 ? ["food.read"] : []);
    expect(
      changes === 0
        ? /^[a-f0-9]{64}$/.test(data.verifier)
        : data.verifier === null,
    ).toBe(true);
    changes++;
    active = data.scopes.length ? data.scopes : null;
    return route.fulfill({ status: 204 });
  });
  let active: string[] | null = null;
  await page.route("**/rpc/pilot_status", (r) => status(false, active)(r));
  await page.goto("/essen");
  await expect(page.getByText(/Zur Vorwoche -1.00 kg/)).toBeVisible();
  await expect(page.getByText(/Geplant: karate/)).toBeVisible();
  await expect(page.getByText(/Absolviert/)).toHaveCount(0);
  await page.getByText("Tagesziele einstellen").click();
  await page.getByLabel("Kalorien (kcal)").fill("900");
  await page.getByLabel("Protein (g)").fill("123");
  await page.getByText("Ziele speichern").click();
  await expect(page.getByText(/Unter 1200 kcal/)).toBeVisible();
  expect(db.rows("food_goals")).toHaveLength(0);
  await page.getByLabel("Kalorien (kcal)").fill("1234");
  await page.getByLabel("Protein (g)").fill("123");
  await page.getByText("Ziele speichern").click();
  await expect(page.getByText("0 / 1234 kcal")).toBeVisible();
  await page.getByText("Carlo · Testzugang").click();
  const create = page.getByText("Zugang erstellen oder ersetzen");
  await expect(create).toBeDisabled();
  await page.getByLabel("Ernährung lesen").check();
  await create.click();
  await expect(page.getByText(/24 Stunden gültig/)).toBeVisible();
  await expect(page.getByText(/Aktiv bis .*food.read/)).toBeVisible();
  expect(await page.content()).not.toMatch(/hc1_[a-f0-9]{16}/); // Geheimnis steht nie im DOM
  await page.getByRole("button", { name: "Geheimnis einmal kopieren" }).click();
  await expect(page.getByRole("button", { name: "Geheimnis einmal kopieren" })).toHaveCount(0);
  await page.reload();
  await page.getByText("Carlo · Testzugang").click();
  await expect(page.getByText(/Aktiv bis .*food.read/)).toBeVisible(); // Stand nach Neuladen vom Server
  await page.getByRole("button", { name: "Zugang widerrufen" }).click();
  await expect(
    page.getByText("Zugang widerrufen.", { exact: true }),
  ).toBeVisible();
  expect(changes).toBe(2);
});

test("Zu großes oder falsches Foto wird lokal abgelehnt", async ({ page }) => {
  await vorbereiten(page);
  let calls = 0;
  await page.route("**/functions/v1/meal-photo", (r) => {
    calls++;
    return r.abort();
  });
  await page.route("**/rpc/pilot_status", status(true));
  await page.goto("/essen");
  await page.getByText("Foto aufnehmen").click();
  await page.getByLabel("Essensfoto").setInputFiles({
    name: "doc.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF"),
  });
  await expect(page.getByText("Foto nicht lesbar.")).toBeVisible();
  await page.getByLabel("Essensfoto").setInputFiles({
    name: "big.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.alloc(12_000_001),
  });
  await expect(page.getByText("Foto nicht lesbar.")).toBeVisible();
  await expect(page.getByAltText("Lokale Vorschau")).toHaveCount(0);
  expect(calls).toBe(0);
});

test("Training: echte Abfragefelder, Tagesgrenze, Garmin und erledigte Pläne ohne Doppelung", async ({ page }) => {
  const db = new Db({
    planned_sessions: [
      { day: "2026-12-12", sport: "kettlebell", status: "erledigt" },
      { day: "2026-12-12", sport: "karate", status: "erledigt" },
      { day: "2026-12-12", sport: "klettern", status: "geplant" },
      { day: "2026-12-12", sport: "ausdauer", status: "ausgelassen" },
    ],
    garmin_activities: [
      { name: "Kraft", type_key: "strength_training", duration_s: 3600, start_local: "2026-12-12T18:00:00" },
      { name: "Nacht", type_key: "running", duration_s: 600, start_local: "2026-12-13T00:00:00" },
    ],
  });
  await vorbereiten(page, db);
  const urls: URL[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/rest/v1/")) urls.push(new URL(r.url()));
  });
  await page.goto("/essen");
  await expect(page.getByText(/Absolviert: Kraft 60 min, karate/)).toBeVisible();
  await expect(page.getByText(/Geplant: klettern/)).toBeVisible();
  await expect(page.getByText(/Ausgelassen: ausdauer/)).toBeVisible();
  await expect(page.getByText(/Nacht/)).toHaveCount(0);
  for (const [table, select] of Object.entries(selects)) {
    const hit = urls.filter((u) => u.pathname.endsWith("/" + table));
    expect(hit.length, table).toBeGreaterThan(0);
    expect(hit.some((u) => u.searchParams.get("select") === select), table).toBe(true);
  }
  const garmin = urls.find((u) => u.pathname.endsWith("/garmin_activities") && u.searchParams.get("select") === selects.garmin_activities)!;
  expect(garmin.searchParams.getAll("start_local")).toEqual(["gte.2026-12-12T00:00:00", "lt.2026-12-13T00:00:00"]);
  expect(urls.some((u) => u.search.includes("pilot"))).toBe(false);
});

test("Foto-Zustimmung wird getrennt gespeichert und nach Neuladen angezeigt", async ({ page }) => {
  await vorbereiten(page);
  let photo = false;
  await page.route("**/rpc/pilot_status", (r) => status(photo)(r));
  await page.route("**/rpc/pilot_photo_optin", (r) => {
    expect(r.request().postDataJSON()).toEqual({ allow: true });
    photo = true;
    return r.fulfill({ status: 204 });
  });
  await page.goto("/essen");
  await page.getByText("Foto aufnehmen").click();
  await expect(page.getByLabel("Essensfoto")).toBeDisabled();
  await page.getByLabel(/Foto-Analyse erlauben/).click();
  await expect(page.getByLabel(/Foto-Analyse erlauben/)).toBeChecked();
  await expect(page.getByLabel("Essensfoto")).toBeEnabled();
  await page.reload();
  await page.getByText("Foto aufnehmen").click();
  await expect(page.getByLabel(/Foto-Analyse erlauben/)).toBeChecked();
});

test("Unbestätigte Mahlzeit überlebt ein Neuladen mit gleicher ID", async ({ page }) => {
  const db = new Db();
  await vorbereiten(page, db);
  await page.goto("/essen");
  await page.getByPlaceholder(/Skyr/).fill("200 g Skyr");
  await page.route("**/food_log?*", (r) => r.abort(), { times: 1 });
  await page.getByLabel("Kalorien (kcal)").last().press("Enter");
  await expect(page.getByText(/Speichern unbestätigt/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Unbestätigte Mahlzeit wiederhergestellt/)).toBeVisible();
  await page.getByLabel("Kalorien (kcal)").last().press("Enter");
  await expect(page.getByText("Mahlzeit gespeichert")).toBeVisible();
  expect(db.rows("food_log")).toHaveLength(1);
});
