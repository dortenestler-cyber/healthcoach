import { test, expect } from "@playwright/test";
import { vorbereiten } from "./mock";

// Feste Designentscheidungen als Messung (docs/DESIGN-REGELN.md). Unabhängig von Bildvergleichen.
// iPhone 14: 390 × 844.
const SEITEN = ["/", "/tagebuch", "/training", "/zyklus", "/gesundheit"];

for (const pfad of SEITEN) {
  test(`Coach-Knopf unten rechts über der Tab-Leiste ${pfad}`, async ({ page }) => {
    await vorbereiten(page);
    await page.goto(pfad);
    const knopf = page.locator(".coach-fab");
    const leiste = page.locator(".tabbar");
    await knopf.waitFor();
    await leiste.waitFor();
    const k = (await knopf.boundingBox())!;
    const l = (await leiste.boundingBox())!;
    const breite = page.viewportSize()!.width;
    // rechts, 18 px Rand
    expect(Math.round(breite - (k.x + k.width))).toBe(18);
    expect(k.width).toBe(56);
    // über der Tab-Leiste, nicht darauf
    expect(k.y + k.height).toBeLessThanOrEqual(l.y);
    expect(l.y - (k.y + k.height)).toBeLessThanOrEqual(40);
    // Tab-Leiste ganz unten
    expect(Math.round(l.y + l.height)).toBe(page.viewportSize()!.height);
  });
}

test("Banner: oben unter der Statusleiste, in Sage-Glas, mittig", async ({ page }) => {
  await vorbereiten(page);
  await page.goto("/");
  await page.locator(".tabbar").waitFor();
  // Dieselbe Struktur wie components/ui/Toast.tsx, direkt im body
  await page.evaluate(() => {
    const d = document.createElement("div");
    d.className = "toast";
    d.setAttribute("role", "status");
    d.innerHTML = '<span class="toast-text"><span class="toast-dot"></span>Wasser eingetragen</span><button class="toast-action">Rückgängig</button>';
    document.body.appendChild(d);
  });
  const toast = page.locator(".toast");
  const b = (await toast.boundingBox())!;
  const breite = page.viewportSize()!.width;
  expect(b.y).toBeLessThanOrEqual(24);
  expect(Math.round(b.x + b.width / 2)).toBe(breite / 2);
  expect(await toast.evaluate((e) => getComputedStyle(e).backdropFilter)).toContain("blur");
  await expect(toast).toHaveScreenshot("banner.png");
});

test("Tab-Leiste: Heute, Training, + in der Mitte, Zyklus, Gesundheit", async ({ page }) => {
  await vorbereiten(page);
  await page.goto("/");
  await page.locator(".tabbar").waitFor();
  const namen = (await page.locator(".tabbar .tab").allInnerTexts()).map((t) => t.trim());
  expect(namen).toEqual(["Heute", "Training", "Zyklus", "Gesundheit"]);
});

test("Wetterszene steht auf allen Seiten, Animation nur auf Heute", async ({ page }) => {
  await vorbereiten(page);
  for (const pfad of ["/", "/training", "/zyklus", "/gesundheit"]) {
    await page.goto(pfad);
    await page.locator(".tabbar").waitFor();
    const szene = page.locator(".wetter-bg");
    await expect(szene, pfad).toHaveCount(1);
    if (pfad === "/") await expect(szene).toHaveAttribute("data-animiert", "ja");
    if (pfad !== "/") expect(await szene.getAttribute("data-animiert"), pfad).toBeNull();
  }
});
