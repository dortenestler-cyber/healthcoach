import { test, expect } from "@playwright/test";
import { vorbereiten } from "./mock";
import { Db } from "./db";

// Wichtige Abläufe mit einer Datenbank-Attrappe, die sich Änderungen merkt.

test("Getränk eintragen und rückgängig machen", async ({ page }) => {
  const db = new Db();
  await vorbereiten(page, db);
  await page.goto("/getraenke");
  await page.locator(".tabbar").waitFor();

  await page.getByRole("button", { name: /250 ml\s*Glas/ }).click();
  const toast = page.locator(".toast");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("eingetragen");
  expect(db.rows("drink_log")).toHaveLength(1);
  expect(db.rows("drink_log")[0]).toMatchObject({ kind: "wasser", day: "2026-12-12", source: "app" });

  await toast.getByRole("button", { name: "Rückgängig" }).click();
  await expect.poll(() => db.rows("drink_log").length).toBe(0);
});

test("Training einplanen und wieder löschen", async ({ page }) => {
  const db = new Db();
  await vorbereiten(page, db);
  await page.goto("/training");
  await page.getByRole("button", { name: "Einplanen", exact: true }).click();

  await page.getByRole("button", { name: "Kettlebell", exact: true }).click();
  await page.getByRole("button", { name: "Planen", exact: true }).click();
  await expect.poll(() => db.rows("planned_sessions").length).toBe(1);
  expect(db.rows("planned_sessions")[0]).toMatchObject({ day: "2026-12-12", sport: "kettlebell", source: "eigen" });

  await page.getByRole("button", { name: "Mehr", exact: true }).click();
  await page.getByRole("button", { name: "Löschen" }).first().click();
  await expect.poll(() => db.rows("planned_sessions").length).toBe(0);
});

test("Kalender: Termin anlegen", async ({ page }) => {
  const db = new Db();
  await vorbereiten(page, db);
  await page.goto("/?kalender=1&von=heute");
  await page.getByRole("button", { name: /^12\. Dezember/ }).waitFor();

  // Termin am gewählten Tag
  await page.getByRole("button", { name: "Termin hinzufügen" }).click();
  await page.getByLabel("Titel").fill("Blutabnahme");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect.poll(() => db.rows("kalender_termine").length).toBe(1);
  expect(db.rows("kalender_termine")[0]).toMatchObject({ day: "2026-12-12", titel: "Blutabnahme" });
});
