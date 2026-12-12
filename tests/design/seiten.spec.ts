import { test, expect } from "@playwright/test";
import { vorbereiten } from "./mock";

// Hauptseiten im iPhone-Format. Fällt ein Bild anders aus als das Referenzbild, schlägt der Check fehl.
const SEITEN = [
  ["heute", "/"],
  ["tagebuch", "/tagebuch"],
  ["training", "/training"],
  ["zyklus", "/zyklus"],
  ["gesundheit", "/gesundheit"],
] as const;

for (const [name, pfad] of SEITEN) {
  test(`Seite ${name}`, async ({ page }) => {
    await vorbereiten(page);
    await page.goto(pfad);
    await page.locator(".tabbar").waitFor();
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`${name}.png`);
  });
}
