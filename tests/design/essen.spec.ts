import { test, expect } from "@playwright/test";
import { vorbereiten } from "./mock";
import { Db } from "./db";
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
    return route.fulfill({ status: 204 });
  });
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
  await page.getByRole("button", { name: "Ausblenden", exact: true }).click();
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
