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
  await page.getByPlaceholder(/Skyr/).fill("200 g Skyr und 30 g Haferflocken");
  await page.getByText("Werte vorschlagen").click();
  const kcal = page.getByLabel("Kalorien (kcal)").last();
  await expect(kcal).toHaveValue("237");
  await kcal.fill("240");
  await page.route("**/food_log?*", (r) => r.abort(), { times: 1 });
  await page.getByText("Mahlzeit speichern").click();
  await expect(page.getByText(/Speichern unbestätigt/)).toBeVisible();
  await page.getByText("Mahlzeit speichern").click();
  await expect(page.getByText("240 kcal")).toBeVisible();
  expect(db.rows("food_log")).toHaveLength(1);
  expect(Object.keys(db.rows("food_log")[0]).sort()).toEqual([
    "day",
    "id",
    "kcal",
    "protein",
  ]);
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
  await page
    .getByLabel("Essensfoto")
    .setInputFiles({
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
