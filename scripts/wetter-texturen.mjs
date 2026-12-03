// Erzeugt die Wolkentexturen für den Wetter-Hintergrund (public/wetter/*.webp).
// Aufruf: node scripts/wetter-texturen.mjs   (braucht playwright und sharp)
// Jede Textur ist Rauschen (feTurbulence) mit weicher Schwelle, eine helle Schicht über einer dunkleren, tiefer liegenden Schicht (Volumen).
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");
import { mkdirSync } from "node:fs";

const W = 560, H = 230;
const hell = [0.97, 0.98, 1], blau = [0.62, 0.7, 0.83];
// name: [Lichtfarbe, Schattenfarbe, Schwelle, Seed, Frequenz, Unschärfe, Oktaven, Deckkraft]
const T = {
  "klar-1": [hell, [0.74, 0.82, 0.93], 1.66, 3, "0.0065 0.014", 2.2, 5, 0.7],
  "klar-2": [hell, hell, 1.8, 9, "0.0065 0.014", 2.4, 5, 0.45],
  "wolkig-1": [hell, blau, 1.3, 5, "0.0065 0.014", 2.4, 5, 0.85],
  "wolkig-2": [hell, [0.7, 0.78, 0.88], 1.46, 2, "0.0065 0.014", 2.2, 5, 1],
  "bedeckt-1": [[0.78, 0.81, 0.85], [0.42, 0.46, 0.52], 0.95, 7, "0.0065 0.014", 2.6, 5, 0.95],
  "bedeckt-2": [[0.88, 0.9, 0.93], [0.55, 0.59, 0.65], 1.28, 4, "0.0065 0.014", 2.4, 5, 0.8],
  "nebel-1": [[0.9, 0.92, 0.94], [0.9, 0.92, 0.94], 0.95, 6, "0.003 0.03", 5, 4, 0.7],
  "nebel-2": [[0.95, 0.96, 0.97], [0.95, 0.96, 0.97], 1.15, 1, "0.004 0.045", 6, 3, 0.6],
  "regen-1": [[0.5, 0.56, 0.66], [0.16, 0.2, 0.28], 0.78, 12, "0.0065 0.014", 2.4, 5, 1],
  "regen-2": [[0.62, 0.68, 0.77], [0.26, 0.31, 0.4], 1.12, 13, "0.0065 0.014", 2.2, 5, 0.85],
  "schnee-1": [[0.97, 0.98, 1], [0.62, 0.68, 0.77], 0.95, 15, "0.0065 0.014", 2.4, 5, 0.95],
  "schnee-2": [[1, 1, 1], [0.74, 0.79, 0.86], 1.3, 16, "0.0065 0.014", 2.2, 5, 0.85],
  "gewitter-1": [[0.36, 0.3, 0.55], [0.08, 0.06, 0.14], 0.7, 21, "0.0065 0.014", 2.4, 5, 1],
  "gewitter-2": [[0.5, 0.44, 0.72], [0.16, 0.13, 0.28], 1.05, 22, "0.0065 0.014", 2.2, 5, 0.85],
  "nacht-klar-1": [[0.2, 0.27, 0.45], [0.2, 0.27, 0.45], 1.75, 31, "0.0065 0.014", 2.4, 5, 0.55],
  "nacht-wolkig-1": [[0.34, 0.42, 0.64], [0.1, 0.14, 0.27], 1.1, 32, "0.0065 0.014", 2.4, 5, 0.95],
  "nacht-wolkig-2": [[0.42, 0.5, 0.72], [0.14, 0.19, 0.34], 1.36, 33, "0.0065 0.014", 2.2, 5, 0.7],
};
const filt = (id, [r, g, b], cover, seed, freq, blur, oct) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}"/><feColorMatrix values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 3.4 0 0 0 ${-cover}"/><feGaussianBlur stdDeviation="${blur}"/></filter>`;

mkdirSync("public/wetter", { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: H } });
for (const [name, [l, s, c, seed, freq, blur, oct, op]] of Object.entries(T)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${filt("s", s, c - 0.05, seed, freq, blur, oct)}${filt("l", l, c, seed, freq, blur, oct)}</defs><g opacity="${op}"><rect y="9" width="${W}" height="${H}" filter="url(#s)" opacity=".85"/><rect width="${W}" height="${H}" filter="url(#l)"/></g></svg>`;
  await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
  const png = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
  await sharp(png).webp({ quality: 70, alphaQuality: 80 }).toFile(`public/wetter/${name}.webp`);
}
await b.close();
