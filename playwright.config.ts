import { defineConfig, devices } from "@playwright/test";

// Designschutz: Bildschirmfotos im iPhone-Format gegen gespeicherte Referenzbilder.
// Die App läuft mit erfundenen Supabase-Antworten (tests/design/mock.ts), ohne Netz und ohne Schlüssel.
const PORT = 3100;

export default defineConfig({
  testDir: "tests/design",
  outputDir: "test-results",
  snapshotPathTemplate: "{testDir}/referenz/{testFilePath}/{arg}{ext}",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled", caret: "hide" } },
  use: {
    ...devices["iPhone 14"],
    browserName: "chromium",
    locale: "de-DE",
    timezoneId: "Europe/Berlin",
    colorScheme: "dark",
    reducedMotion: "reduce",
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
