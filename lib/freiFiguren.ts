// Figuren für Übungen mit Körpergewicht, Kurzhantel, Langhantel, Kettlebell und die Karate-Kraftübungen.
// Gelenkpunkte wie in maschinenFiguren.ts, hier aus Winkeln gerechnet (0 = rechts, 90 = unten, -90 = oben), Seitenansicht nach rechts.
// Jede Figur wird aus zwei Posen (Start, Ende) gebaut, danach gemeinsam skaliert, mittig gesetzt und auf den Boden gestellt.
// Das Gewicht in der Hand (bell) zeichnet UebungsBild.tsx je nach Gerät (Kettlebell, Kurzhantel, Langhantel); Körpergewicht zeichnet keins.
// Zuordnung Name → Figur steht unten in FREI_BILD.

import type { P, Teil, Pose, FigurDaten } from "@/lib/maschinenFiguren";

const rad = (d: number) => (d * Math.PI) / 180;
const v = (o: P, d: number, l: number): P => [o[0] + l * Math.cos(rad(d)), o[1] + l * Math.sin(rad(d))];

type Q = {
  p: P; t: number; th: number; sh: number; // Becken, Rumpf-, Oberschenkel-, Unterschenkelwinkel
  ua?: number; fa?: number; // Oberarm, Unterarm
  ua2?: number; fa2?: number; zwei?: boolean; // zweiter Arm (Vorderansicht oder Stütz), zwei = auch dort ein Gewicht
  th2?: number; sh2?: number; // zweites Bein
  hk?: number; // Kopfrichtung
  seil?: P;
};
type Teile = (z: Pose, o: Pose) => Teil[];
type Opt = { frei?: boolean; halten?: boolean; boden?: boolean };

const roh = (q: Q): Pose => {
  const s = v(q.p, q.t, 34);
  const z: Pose = { h: v(s, q.hk ?? q.t, 14), s, p: q.p, k: v(q.p, q.th, 22), f: [0, 0] };
  z.f = v(z.k, q.sh, 20);
  if (q.ua !== undefined && q.fa !== undefined) { z.e = v(s, q.ua, 16); z.a = v(z.e, q.fa, 16); z.bell = z.a; }
  if (q.ua2 !== undefined && q.fa2 !== undefined) { z.e2 = v(s, q.ua2, 16); z.a2 = v(z.e2, q.fa2, 16); if (q.zwei) z.bell2 = z.a2; }
  if (q.th2 !== undefined && q.sh2 !== undefined) { z.k2 = v(q.p, q.th2, 22); z.f2 = v(z.k2, q.sh2, 20); }
  if (q.seil) z.seil = q.seil;
  return z;
};

const PUNKTE = ["h", "s", "p", "k", "f", "e", "a", "k2", "f2", "e2", "a2", "bell", "bell2", "seil"] as const;
const alle = (z: Pose): P[] => PUNKTE.map((k) => z[k]).filter((x): x is P => !!x);
const abb = (z: Pose, fn: (pt: P) => P): Pose => {
  const r: Pose = { ...z };
  for (const k of PUNKTE) { const pt = z[k]; if (pt) r[k] = fn(pt) as never; }
  return r;
};
const r1 = (n: number) => Math.round(n * 10) / 10;

const BODEN: Teil = [4, 113, 116, 113, 2.5];

function fig(name: string, la: string, lb: string, muskeln: string[], qa: Q, qb: Q, m?: Teile, opt: Opt = {}): FigurDaten {
  const ra = roh(qa), rb = roh(qb);
  const pts = [...alle(ra), ...alle(rb)];
  const minx = Math.min(...pts.map((x) => x[0])), maxx = Math.max(...pts.map((x) => x[0]));
  const miny = Math.min(...pts.map((x) => x[1])), maxy = Math.max(...pts.map((x) => x[1]));
  const sc = Math.min(1, 96 / (maxy - miny), 100 / (maxx - minx));
  const dx = 60 - ((minx + maxx) / 2) * sc;
  const dy = opt.frei ? 60 - ((miny + maxy) / 2) * sc : 109 - maxy * sc;
  const fn = (pt: P): P => [r1(pt[0] * sc + dx), r1(pt[1] * sc + dy)];
  const a = abb(ra, fn), b = abb(rb, fn);
  const teile = (z: Pose, o: Pose): Teil[] => [...(opt.frei ? [] : [BODEN]), ...(m ? m(z, o) : [])];
  a.m = teile(a, b); b.m = teile(b, a);
  return { name, a, b, la, lb, muskeln, halten: opt.halten };
}

// Spiegeln: alle Winkel an der Senkrechten gespiegelt (für Seitenwechsel)
const spiegel = (q: Q): Q => {
  const w = (x?: number) => (x === undefined ? undefined : 180 - x);
  return { ...q, p: [112 - q.p[0], q.p[1]], t: 180 - q.t, th: 180 - q.th, sh: 180 - q.sh, ua: w(q.ua), fa: w(q.fa), ua2: w(q.ua2), fa2: w(q.fa2), th2: w(q.th2), sh2: w(q.sh2), hk: w(q.hk) };
};

// ----- Zubehör -----
const dick = (x1: number, y1: number, x2: number, y2: number, w = 4): Teil => [x1, y1, x2, y2, w];
const sitzfl = (z: Pose, lehne = true): Teil[] => [
  dick(z.p[0] - 12, z.p[1] + 6, z.p[0] + 26, z.p[1] + 6, 4), dick(z.p[0] + 4, z.p[1] + 6, z.p[0] + 4, 113, 2),
  ...(lehne ? [dick(z.p[0] - 12, z.p[1] + 6, z.p[0] - 12, z.p[1] - 44, 4)] : []),
];
const bankflach = (z: Pose): Teil[] => {
  const y = z.p[1] + 6, x1 = Math.min(z.s[0], z.h[0]) - 6, x2 = z.p[0] + 12;
  return [dick(x1, y, x2, y, 5), dick(x1 + 6, y, x1 + 6, 113, 2), dick(x2 - 6, y, x2 - 6, 113, 2)];
};
const bankschraeg = (z: Pose): Teil[] => {
  const n: P = [-2.6, 3.4];
  return [dick(z.s[0] + n[0], z.s[1] + n[1], z.p[0] + n[0], z.p[1] + n[1], 5), dick(z.p[0] - 4, z.p[1] + 6, z.p[0] + 18, z.p[1] + 6, 4), dick(z.p[0] + 6, z.p[1] + 6, z.p[0] + 6, 113, 2)];
};
const kiste = (x1: number, x2: number, oben: number): Teil[] => [dick(x1, (oben + 113) / 2, x2, (oben + 113) / 2, 113 - oben)];
const reck = (z: Pose): Teil[] => (z.a ? [dick(z.a[0] - 30, z.a[1] - 1, z.a[0] + 26, z.a[1] - 1, 3)] : []);
const wand = (x: number): Teil[] => [dick(x, 6, x, 113, 3)];

// ----- Haltungen -----
const STEH = { p: [56, 72] as P, t: -90, th: 90, sh: 90 };
const UNTEN = { ua: 92, fa: 92 };
const RUECK = { ua: 70, fa: -120 }; // Stange im Nacken
const RACK = { ua: 70, fa: -130 }; // Gewicht an der Schulter
const FRONT = { ua: 12, fa: -110 }; // Stange vorn auf den Schultern
const HOCH = { ua: -90, fa: -90 };
const VORN = { ua: 5, fa: 5 };
// Kniebeuge unten
const HOCKE = { t: -72, th: -8, sh: 106 };
const HP: P = [42, 86];
// Liegen auf dem Rücken, Kopf links, Knie angestellt
const LIEGE = { t: 180, th: 35, sh: 95 };
const LP: P = [62, 80];
// Stütz (Plank): Hände auf dem Boden, Körper gerade
const STUETZ = { t: -25, th: 155, sh: 155 };
const SP: P = [58, 74];

const SIT: Q = { p: [50, 88], t: -92, th: 0, sh: 90 };

export const FREI_FIGUREN: Record<string, FigurDaten> = {
  // ===== Liegestütz-Familie =====
  "knie-liegestuetz": fig("Knieliegestütz", "Oben", "Unten", ["brust", "trizeps", "schultern"],
    { p: [50, 82], t: -16, th: 168, sh: -150, ua: 90, fa: 90 },
    { p: [50, 90], t: -8, th: 168, sh: -150, ua: 157, fa: 35 }),
  pike: fig("Pike-Liegestütz", "Oben", "Unten", ["schultern", "trizeps", "rumpf"],
    { p: [50, 52], t: 18, th: 120, sh: 120, hk: 70, ua: 90, fa: 90 },
    { p: [50, 58], t: 36, th: 120, sh: 120, hk: 85, ua: 150, fa: 50 }),
  "liegestuetz-erhoeht": fig("Füße erhöhte Liegestütze", "Oben", "Unten", ["brust", "schultern", "trizeps"],
    { p: [52, 72], t: -4, th: 168, sh: 168, ua: 90, fa: 90 },
    { p: [52, 78], t: 4, th: 168, sh: 168, ua: 157, fa: 35 },
    (z) => [dick(z.f[0] - 8, z.f[1] + 6, z.f[0] + 10, z.f[1] + 6, 5), dick(z.f[0], z.f[1] + 6, z.f[0], 113, 2)]),
  "dips-stuhl": fig("Dips am Stuhl", "Oben", "Unten", ["trizeps", "brust", "schultern"],
    { p: [56, 74], t: -80, th: 15, sh: 95, ua: 105, fa: 100 },
    { p: [56, 90], t: -78, th: 15, sh: 95, ua: 125, fa: 60 },
    (z) => z.a ? [dick(z.a[0] - 16, z.a[1] + 4, z.a[0] + 6, z.a[1] + 4, 5), dick(z.a[0] - 10, z.a[1] + 4, z.a[0] - 10, 113, 2)] : []),
  "dips-barren": fig("Dips am Barren", "Oben", "Unten", ["trizeps", "brust", "schultern"],
    { p: [56, 66], t: -90, th: 92, sh: 125, ua: 90, fa: 90 },
    { p: [56, 80], t: -80, th: 92, sh: 125, ua: 140, fa: 35 },
    (z) => z.a ? [dick(z.a[0] - 8, z.a[1] + 3, z.a[0] + 16, z.a[1] + 3, 4), dick(z.a[0] + 16, z.a[1] + 3, z.a[0] + 16, 113, 3)] : [], { frei: true }),
  klimmzug: fig("Klimmzug", "Hängen", "Oben", ["ruecken", "bizeps", "unterarme"],
    { p: [58, 84], t: -90, th: 90, sh: 135, ua: -90, fa: -90 },
    { p: [58, 70], t: -90, th: 90, sh: 135, ua: -125, fa: -50 }, reck, { frei: true }),
  "rudern-tisch": fig("Rudern unter dem Tisch", "Hängen", "Oben", ["ruecken", "bizeps", "rumpf"],
    { p: [62, 90], t: -160, th: 18, sh: 18, ua: -90, fa: -90 },
    { p: [62, 86], t: -150, th: 18, sh: 18, ua: -135, fa: -45 },
    (z) => z.a ? [dick(z.a[0] - 8, z.a[1] - 1, z.a[0] + 8, z.a[1] - 1, 4), dick(z.a[0], z.a[1] - 1, z.a[0], 113, 2)] : []),

  // ===== Kniebeugen =====
  kniebeuge: fig("Kniebeuge", "Stehen", "Unten", ["quads", "gesaess", "rumpf"],
    { ...STEH, ...VORN }, { p: HP, ...HOCKE, ...VORN }),
  "kniebeuge-lang": fig("Kniebeuge mit Langhantel", "Stehen", "Unten", ["quads", "gesaess", "ruecken"],
    { ...STEH, ...RUECK }, { p: [38, 86], t: -62, th: -6, sh: 106, ...RUECK }),
  "kniebeuge-hanteln": fig("Kniebeuge mit Hanteln", "Stehen", "Unten", ["quads", "gesaess", "unterarme"],
    { ...STEH, ...UNTEN }, { p: HP, ...HOCKE, ua: 98, fa: 98 }),
  frontkniebeuge: fig("Frontkniebeuge", "Stehen", "Unten", ["quads", "gesaess", "rumpf"],
    { ...STEH, ...FRONT }, { p: HP, t: -84, th: -8, sh: 106, ...FRONT }),
  "overhead-squat": fig("Overhead Squat", "Stehen", "Unten", ["quads", "schultern", "rumpf"],
    { ...STEH, ...HOCH }, { p: [42, 86], t: -68, th: -8, sh: 106, ua: -100, fa: -100 }),
  "sumo-kniebeuge": fig("Sumo-Kniebeuge", "Stehen", "Unten", ["quads", "gesaess", "beinbeuger"],
    { p: [60, 72], t: -90, th: 80, sh: 90, th2: 100, sh2: 90, ua: 94, fa: 90, ua2: 86, fa2: 90 },
    { p: [60, 92], t: -90, th: 40, sh: 95, th2: 140, sh2: 85, ua: 94, fa: 90, ua2: 86, fa2: 90 }),
  "sprung-kniebeuge": fig("Sprungkniebeuge", "Hocke", "Sprung", ["quads", "gesaess", "waden"],
    { p: HP, ...HOCKE, ua: 150, fa: 150 },
    { p: [56, 38], t: -90, th: 90, sh: 100, ua: -75, fa: -80 }),
  "box-jump": fig("Box Jump", "Absprung", "Oben", ["quads", "gesaess", "waden"],
    { p: [34, 86], ...HOCKE, ua: 150, fa: 150 },
    { p: [84, 60], t: -80, th: 25, sh: 95, ua: 30, fa: 20 },
    (z, o) => kiste(Math.max(z.f[0], o.f[0]) - 14, Math.max(z.f[0], o.f[0]) + 16, Math.min(z.f[1], o.f[1]) + 4)),
  pistol: fig("Pistol Squat", "Stehen", "Unten", ["quads", "gesaess", "rumpf"],
    { ...STEH, ...VORN, th2: 92, sh2: 92 },
    { p: [44, 88], t: -68, th: 8, sh: 112, th2: -4, sh2: -4, ...VORN }),
  wandsitz: fig("Wandsitz", "Sitzen", "Sitzen", ["quads", "gesaess"],
    { p: [50, 84], t: -90, th: 0, sh: 90, ...VORN }, { p: [50, 84], t: -90, th: 0, sh: 90, ...VORN },
    (z) => wand(z.p[0] - 12), { halten: true }),
  "step-up": fig("Step-up", "Unten", "Oben", ["quads", "gesaess"],
    { p: [48, 66], t: -88, th: 6, sh: 94, th2: 82, sh2: 88, ...UNTEN },
    { p: [56, 46], t: -90, th: 90, sh: 90, th2: 0, sh2: 92, ...UNTEN },
    (z, o) => kiste(Math.min(z.f[0], o.f[0]) - 16, Math.max(z.f[0], o.f[0]) + 10, Math.max(z.f[1], o.f[1]) + 4)),
  "step-up-lang": fig("Step-up mit Langhantel", "Unten", "Oben", ["quads", "gesaess"],
    { p: [48, 66], t: -88, th: 6, sh: 94, th2: 82, sh2: 88, ...RUECK },
    { p: [56, 46], t: -90, th: 90, sh: 90, th2: 0, sh2: 92, ...RUECK },
    (z, o) => kiste(Math.min(z.f[0], o.f[0]) - 16, Math.max(z.f[0], o.f[0]) + 10, Math.max(z.f[1], o.f[1]) + 4)),

  // ===== Ausfallschritte =====
  "ausfall-lang": fig("Ausfallschritt mit Langhantel", "Start", "Unten", ["quads", "gesaess"],
    { ...STEH, ...RUECK },
    { p: [60, 76], t: -90, th: 10, sh: 90, th2: 118, sh2: -160, ...RUECK }),
  "seitlicher-ausfall": fig("Seitlicher Ausfallschritt", "Start", "Unten", ["quads", "gesaess", "beinbeuger"],
    { p: [60, 72], t: -90, th: 80, sh: 90, th2: 100, sh2: 90, ua: 92, fa: 92 },
    { p: [48, 88], t: -88, th: 20, sh: 95, th2: 40, sh2: 40, ua: 92, fa: 92 }),
  bulgarian: fig("Bulgarian Split Squat", "Start", "Unten", ["quads", "gesaess"],
    { p: [58, 62], t: -90, th: 90, sh: 90, th2: 112, sh2: -165, ...UNTEN },
    { p: [58, 80], t: -85, th: 14, sh: 98, th2: 125, sh2: -165, ...UNTEN },
    (z) => z.f2 ? [dick(z.f2[0] - 12, z.f2[1] + 5, z.f2[0] + 4, z.f2[1] + 5, 4), dick(z.f2[0] - 4, z.f2[1] + 5, z.f2[0] - 4, 113, 2)] : []),
  "bulgarian-lang": fig("Bulgarian Split Squat mit Langhantel", "Start", "Unten", ["quads", "gesaess"],
    { p: [58, 62], t: -90, th: 90, sh: 90, th2: 112, sh2: -165, ...RUECK },
    { p: [58, 80], t: -85, th: 14, sh: 98, th2: 125, sh2: -165, ...RUECK },
    (z) => z.f2 ? [dick(z.f2[0] - 12, z.f2[1] + 5, z.f2[0] + 4, z.f2[1] + 5, 4), dick(z.f2[0] - 4, z.f2[1] + 5, z.f2[0] - 4, 113, 2)] : []),
  "sprung-ausfall": fig("Sprung-Ausfallschritt", "Unten", "Sprung", ["quads", "gesaess", "waden"],
    { p: [60, 76], t: -90, th: 10, sh: 90, th2: 118, sh2: -160, ua: 150, fa: 150 },
    { p: [58, 46], t: -88, th: 50, sh: 100, th2: 120, sh2: 140, ua: -60, fa: -50 }),

  // ===== Hüfte, Waden =====
  "glute-bridge": fig("Glute Bridge", "Unten", "Oben", ["gesaess", "beinbeuger"],
    { p: [58, 102], t: 180, th: -45, sh: 75, ua: 0, fa: 0 },
    { p: [58, 84], t: 140, th: -5, sh: 88, ua: 0, fa: 0 }),
  "glute-bridge-einbeinig": fig("Einbeinige Glute Bridge", "Unten", "Oben", ["gesaess", "beinbeuger"],
    { p: [58, 102], t: 180, th: -45, sh: 75, th2: -50, sh2: -50, ua: 0, fa: 0 },
    { p: [58, 84], t: 140, th: -5, sh: 88, th2: -55, sh2: -55, ua: 0, fa: 0 }),
  "hip-thrust": fig("Hip Thrust", "Unten", "Oben", ["gesaess", "beinbeuger"],
    { p: [62, 100], t: -130, th: -35, sh: 80, ua: 12, fa: 12 },
    { p: [66, 83], t: -170, th: 8, sh: 92, ua: 8, fa: 8 },
    (z) => [dick(z.s[0] - 20, z.s[1] + 6, z.s[0] + 8, z.s[1] + 6, 6), dick(z.s[0] - 14, z.s[1] + 6, z.s[0] - 14, 113, 2)]),
  wadenheben: fig("Wadenheben", "Unten", "Oben", ["waden"],
    { ...STEH, ...UNTEN }, { ...STEH, p: [56, 64], ...UNTEN }),
  "wadenheben-einbeinig": fig("Einbeiniges Wadenheben", "Unten", "Oben", ["waden"],
    { ...STEH, th2: 92, sh2: -150, ...UNTEN }, { ...STEH, p: [56, 64], th2: 92, sh2: -150, ...UNTEN }),
  "huefte-heben": fig("Hüftbeuger-Heben im Stand", "Stehen", "Knie oben", ["rumpf", "quads"],
    { ...STEH, ...UNTEN, th2: 92, sh2: 92 }, { ...STEH, ...UNTEN, th: 90, sh: 90, th2: -5, sh2: 92 }),

  // ===== Rumpf und Ganzkörper =====
  superman: fig("Superman", "Liegen", "Oben", ["ruecken", "gesaess"],
    { p: [40, 100], t: -4, th: 184, sh: 184, ua: -4, fa: -4 },
    { p: [40, 98], t: -20, th: 200, sh: 200, hk: -32, ua: -28, fa: -28 }),
  "bird-dog": fig("Bird Dog", "Vierfüßler", "Gestreckt", ["rumpf", "ruecken", "gesaess"],
    { p: [36, 90], t: -17, th: 90, sh: 173, ua: 90, fa: 90 },
    { p: [36, 90], t: -12, th: 90, sh: 173, th2: 174, sh2: 174, ua: -6, fa: -6 }),
  plank: fig("Plank", "Halten", "Halten", ["rumpf", "schultern"],
    { p: [48, 90], t: -12, th: 168, sh: 168, ua: 90, fa: 0 }, { p: [48, 90], t: -12, th: 168, sh: 168, ua: 90, fa: 0 }, undefined, { halten: true }),
  "plank-tap": fig("Plank mit Schulter-Tap", "Stütz", "Tap", ["rumpf", "schultern"],
    { p: SP, ...STUETZ, ua: 90, fa: 90 }, { p: SP, ...STUETZ, ua: 40, fa: -70 }),
  seitstuetz: fig("Seitstütz", "Halten", "Halten", ["rumpf"],
    { p: [48, 90], t: -168, th: 12, sh: 12, ua: 90, fa: 180, ua2: -90, fa2: -90 },
    { p: [48, 90], t: -168, th: 12, sh: 12, ua: 90, fa: 180, ua2: -90, fa2: -90 }, undefined, { halten: true }),
  "seitstuetz-bein": fig("Seitstütz mit Beinheben", "Stütz", "Bein oben", ["rumpf", "gesaess"],
    { p: [48, 90], t: -168, th: 12, sh: 12, ua: 90, fa: 180, ua2: -90, fa2: -90 },
    { p: [48, 90], t: -168, th: 12, sh: 12, th2: -20, sh2: -20, ua: 90, fa: 180, ua2: -90, fa2: -90 }),
  hollow: fig("Hollow Hold", "Halten", "Halten", ["rumpf"],
    { p: [62, 100], t: -170, th: -18, sh: -18, hk: -160, ua: 176, fa: 176 }, { p: [62, 100], t: -170, th: -18, sh: -18, hk: -160, ua: 176, fa: 176 }, undefined, { halten: true }),
  crunch: fig("Crunch", "Liegen", "Oben", ["rumpf"],
    { p: [62, 102], t: 180, th: -45, sh: 75, ua: -120, fa: 170 },
    { p: [62, 102], t: -148, th: -45, sh: 75, hk: -138, ua: -120, fa: 170 }),
  bicycle: fig("Bicycle Crunch", "Links", "Rechts", ["rumpf"],
    { p: [62, 96], t: -150, th: -75, sh: -10, th2: -25, sh2: -25, hk: -140, ua: -120, fa: 170 },
    { p: [62, 96], t: -150, th: -25, sh: -25, th2: -75, sh2: -10, hk: -140, ua: -120, fa: 170 }),
  "russian-twist": fig("Russian Twist", "Links", "Rechts", ["rumpf"],
    { p: [56, 92], t: -122, th: -40, sh: 20, ua: -10, fa: -10 },
    { p: [56, 92], t: -122, th: -40, sh: 20, ua: -160, fa: -165 }),
  "beinheben-liegend": fig("Beinheben liegend", "Unten", "Oben", ["rumpf"],
    { p: [54, 102], t: 180, th: -8, sh: -8, ua: 0, fa: 0 }, { p: [54, 102], t: 180, th: -90, sh: -90, ua: 0, fa: 0 }),
  "beinheben-haengend": fig("Beinheben hängend", "Hängen", "Oben", ["rumpf", "unterarme"],
    { p: [58, 78], t: -90, th: 92, sh: 92, ua: -90, fa: -90 }, { p: [58, 78], t: -84, th: 4, sh: 0, ua: -90, fa: -90 }, reck, { frei: true }),
  bergsteiger: fig("Bergsteiger", "Links", "Rechts", ["rumpf", "quads"],
    { p: SP, ...STUETZ, th2: 40, sh2: 130, ua: 90, fa: 90 },
    { p: SP, t: -25, th: 40, sh: 130, th2: 155, sh2: 155, ua: 90, fa: 90 }),
  "dead-bug": fig("Dead Bug", "Start", "Gestreckt", ["rumpf"],
    { p: [62, 96], t: 180, th: -90, sh: 0, th2: -90, sh2: 0, ua: -90, fa: -90 },
    { p: [62, 96], t: 180, th: -90, sh: 0, th2: -15, sh2: -15, ua: -175, fa: -175 }),
  burpee: fig("Burpee", "Hocke", "Sprung", ["ganz"],
    { p: [40, 88], t: -52, th: -8, sh: 106, ua: 72, fa: 78 },
    { p: [56, 36], t: -90, th: 92, sh: 100, ua: -75, fa: -80 }),
  hampelmann: fig("Hampelmann", "Zusammen", "Auseinander", ["ganz"],
    { p: [60, 72], t: -90, th: 86, sh: 90, th2: 94, sh2: 90, ua: 100, fa: 105, ua2: 80, fa2: 75 },
    { p: [60, 60], t: -90, th: 62, sh: 80, th2: 118, sh2: 100, ua: -40, fa: -35, ua2: -140, fa2: -145 }),
  skater: fig("Skater", "Links", "Rechts", ["quads", "gesaess", "waden"],
    { p: [52, 74], t: -78, th: 78, sh: 95, th2: 130, sh2: 160, ua: 30, fa: -10 }, spiegel({ p: [52, 74], t: -78, th: 78, sh: 95, th2: 130, sh2: 160, ua: 30, fa: -10 })),
  inchworm: fig("Inchworm", "Vorbeuge", "Stütz", ["rumpf", "schultern", "beinbeuger"],
    { p: [46, 68], t: 62, th: 92, sh: 90, hk: 80, ua: 85, fa: 85 },
    { p: SP, ...STUETZ, ua: 90, fa: 90 }),
  baerengang: fig("Bärengang", "Links", "Rechts", ["ganz"],
    { p: [36, 80], t: -17, th: 70, sh: 150, ua: 90, fa: 90 },
    { p: [36, 80], t: -17, th: 30, sh: 120, ua: 30, fa: 30 }),
  "good-morning": fig("Good Morning", "Stehen", "Vorgebeugt", ["beinbeuger", "gesaess", "ruecken"],
    { ...STEH, ...RUECK }, { p: [38, 70], t: -22, th: 98, sh: 88, ...RUECK }),
  "snow-angel": fig("Reverse Snow Angel", "Arme unten", "Arme vorn", ["ruecken", "schultern"],
    { p: [40, 100], t: -8, th: 184, sh: 184, hk: -16, ua: 180, fa: 180 },
    { p: [40, 100], t: -8, th: 184, sh: 184, hk: -16, ua: -4, fa: -4 }),
  handstand: fig("Handstand an der Wand halten", "Halten", "Halten", ["schultern", "trizeps", "rumpf"],
    { p: [56, 36], t: 90, th: -82, sh: -82, hk: 90, ua: 90, fa: 90 }, { p: [56, 36], t: 90, th: -82, sh: -82, hk: 90, ua: 90, fa: 90 },
    (z) => [dick(z.f[0] + 6, 6, z.f[0] + 6, 113, 3)], { halten: true }),
  "kiba-dachi": fig("Kiba-Dachi-Halten", "Halten", "Halten", ["quads", "gesaess", "rumpf"],
    { p: [60, 90], t: -90, th: 40, sh: 95, th2: 140, sh2: 85, ua: 60, fa: -70 },
    { p: [60, 90], t: -90, th: 40, sh: 95, th2: 140, sh2: 85, ua: 60, fa: -70 }, undefined, { halten: true }),

  // ===== Kreuzheben, Hüftbeuge =====
  kreuzheben: fig("Kreuzheben", "Unten", "Oben", ["beinbeuger", "gesaess", "ruecken"],
    { p: [36, 78], t: -42, th: -4, sh: 98, ...UNTEN }, { ...STEH, ...UNTEN }),
  "rack-pull": fig("Rack Pull", "Knie", "Oben", ["ruecken", "gesaess", "nacken"],
    { p: [42, 76], t: -62, th: 8, sh: 90, ...UNTEN }, { ...STEH, ...UNTEN }),
  "rdl-einbeinig": fig("Einbeiniges Rumänisches Kreuzheben", "Stehen", "Unten", ["beinbeuger", "gesaess", "rumpf"],
    { ...STEH, th2: 98, sh2: 100, ...UNTEN },
    { p: [56, 62], t: -8, th: 92, sh: 88, th2: 188, sh2: 188, ...UNTEN }),

  // ===== Bankdrücken und Brust =====
  bankdruecken: fig("Bankdrücken", "Brust", "Gedrückt", ["brust", "trizeps", "schultern"],
    { p: LP, ...LIEGE, ua: 90, fa: -90 }, { p: LP, ...LIEGE, ...HOCH }, (z) => bankflach(z)),
  schraegbankdruecken: fig("Schrägbankdrücken", "Brust", "Gedrückt", ["brust", "schultern", "trizeps"],
    { p: [60, 88], t: -140, th: 20, sh: 90, ua: 100, fa: -50 }, { p: [60, 88], t: -140, th: 20, sh: 90, ua: -50, fa: -50 }, (z) => bankschraeg(z)),
  "bankdruecken-negativ": fig("Negativ-Bankdrücken", "Brust", "Gedrückt", ["brust", "trizeps"],
    { p: [64, 74], t: 160, th: 35, sh: 95, ua: 100, fa: -80 }, { p: [64, 74], t: 160, th: 35, sh: 95, ua: -80, fa: -80 },
    (z) => [dick(z.s[0] - 6 - 2, z.s[1] + 7, z.p[0] + 12, z.p[1] + 6, 5), dick(z.p[0] + 6, z.p[1] + 6, z.p[0] + 6, 113, 2)]),
  "floor-press": fig("Floor Press", "Ellbogen unten", "Gedrückt", ["trizeps", "brust", "schultern"],
    { p: [62, 102], t: 180, th: -45, sh: 75, ua: 100, fa: -90 }, { p: [62, 102], t: 180, th: -45, sh: 75, ...HOCH }),
  fliegende: fig("Fliegende", "Offen", "Zusammen", ["brust", "schultern"],
    { p: LP, ...LIEGE, ua: 100, fa: 100 }, { p: LP, ...LIEGE, ...HOCH }, (z) => bankflach(z)),
  "fliegende-schraeg": fig("Schrägbank-Fliegende", "Offen", "Zusammen", ["brust", "schultern"],
    { p: [60, 88], t: -140, th: 20, sh: 90, ua: 100, fa: 100 }, { p: [60, 88], t: -140, th: 20, sh: 90, ua: -50, fa: -50 }, (z) => bankschraeg(z)),
  pullover: fig("Pullover", "Hinter dem Kopf", "Über der Brust", ["brust", "ruecken"],
    { p: LP, ...LIEGE, ua: 165, fa: 165 }, { p: LP, ...LIEGE, ...HOCH }, (z) => bankflach(z)),
  "renegade-row": fig("Renegade Row", "Stütz", "Rudern", ["ruecken", "rumpf", "bizeps"],
    { p: SP, ...STUETZ, ua: 90, fa: 90 }, { p: SP, ...STUETZ, ua: 165, fa: 95 }),
  "landmine-press": fig("Landmine Press", "Start", "Gedrückt", ["schultern", "rumpf", "trizeps"],
    { ...STEH, p: [56, 72], t: -90, ua: 70, fa: -110 }, { ...STEH, t: -88, ua: -30, fa: -35 },
    (z) => z.a ? [dick(8, 108, z.a[0] + 5, z.a[1] - 2, 3)] : []),
  "landmine-rotation": fig("Landmine Rotation", "Links", "Rechts", ["rumpf", "schultern", "gesaess"],
    { p: [54, 76], t: -88, th: 80, sh: 95, th2: 100, sh2: 90, ua: 70, fa: 75, ua2: 70, fa2: 75 },
    { p: [54, 76], t: -88, th: 80, sh: 95, th2: 100, sh2: 90, ua: 0, fa: 5, ua2: 0, fa2: 5 },
    (z) => z.a ? [dick(8, 108, z.a[0] + 5, z.a[1], 3)] : []),

  // ===== Schultern =====
  "schulterdruecken-sitzend": fig("Schulterdrücken sitzend", "Start", "Oben", ["schultern", "trizeps"],
    { ...SIT, ua: 75, fa: -95 }, { ...SIT, ...HOCH }, (z) => sitzfl(z)),
  "schulterdruecken-stehend": fig("Schulterdrücken stehend", "Start", "Oben", ["schultern", "trizeps", "rumpf"],
    { ...STEH, ua: 75, fa: -95 }, { ...STEH, ...HOCH }),
  "push-press": fig("Push Press", "Dip", "Oben", ["schultern", "quads", "trizeps"],
    { p: [54, 80], t: -88, th: 62, sh: 108, ua: 75, fa: -95 }, { ...STEH, ...HOCH }),
  "arnold-press": fig("Arnold Press", "Start", "Oben", ["schultern", "trizeps"],
    { ...STEH, ua: 30, fa: -105 }, { ...STEH, ...HOCH }),
  seitheben: fig("Seitheben", "Unten", "Oben", ["schultern"],
    { p: [60, 72], t: -90, th: 86, sh: 90, th2: 94, sh2: 90, ua: 100, fa: 100, ua2: 80, fa2: 80, zwei: true },
    { p: [60, 72], t: -90, th: 86, sh: 90, th2: 94, sh2: 90, ua: 8, fa: 0, ua2: 172, fa2: 180, zwei: true }),
  "seitheben-vorgebeugt": fig("Vorgebeugtes Seitheben", "Unten", "Oben", ["schultern", "ruecken"],
    { p: [44, 72], t: -30, th: 100, sh: 85, ua: 92, fa: 92 }, { p: [44, 72], t: -30, th: 100, sh: 85, ua: -55, fa: -50 }),
  "y-raise": fig("Y-Raise", "Unten", "Oben", ["schultern", "ruecken"],
    { p: [60, 72], t: -90, th: 86, sh: 90, th2: 94, sh2: 90, ua: 100, fa: 100, ua2: 80, fa2: 80, zwei: true },
    { p: [60, 72], t: -90, th: 86, sh: 90, th2: 94, sh2: 90, ua: -52, fa: -52, ua2: -128, fa2: -128, zwei: true }),
  frontheben: fig("Frontheben", "Unten", "Oben", ["schultern"],
    { ...STEH, ...UNTEN }, { ...STEH, ua: -2, fa: -2 }),
  "aufrechtes-rudern-frei": fig("Aufrechtes Rudern", "Unten", "Oben", ["schultern", "nacken"],
    { ...STEH, ...UNTEN }, { ...STEH, ua: -45, fa: 125 }),
  shrugs: fig("Shrugs", "Unten", "Oben", ["nacken", "ruecken"],
    { ...STEH, ...UNTEN }, { ...STEH, p: [56, 68], ...UNTEN }),
  halo: fig("Halo", "Vor der Brust", "Hinter dem Kopf", ["schultern", "rumpf"],
    { ...STEH, ua: 40, fa: -100 }, { ...STEH, ua: -70, fa: 170 }),
  "around-the-world": fig("Around the World", "Vorn", "Hinten", ["rumpf", "schultern"],
    { ...STEH, ua: 30, fa: 40 }, { ...STEH, ua: 150, fa: 130 }),
  "figure-8": fig("Figure 8", "Vorn", "Zwischen den Beinen", ["rumpf", "unterarme", "gesaess"],
    { p: [44, 76], t: -45, th: 40, sh: 100, ua: 80, fa: 85 }, { p: [44, 76], t: -45, th: 40, sh: 100, ua: 118, fa: 100 }),
  windmill: fig("Windmill", "Stehen", "Seitneigung", ["rumpf", "schultern", "beinbeuger"],
    { p: [60, 72], t: -90, th: 78, sh: 90, th2: 102, sh2: 90, ...HOCH, ua2: 100, fa2: 100 },
    { p: [60, 72], t: -145, th: 78, sh: 90, th2: 102, sh2: 90, ...HOCH, ua2: 125, fa2: 105 }),
  thruster: fig("Thruster", "Hocke", "Oben", ["quads", "schultern", "gesaess"],
    { p: HP, t: -76, th: -8, sh: 106, ua: 40, fa: -115 }, { ...STEH, ...HOCH }),
  clean: fig("Clean", "Unten", "Schulter", ["gesaess", "beinbeuger", "schultern"],
    { p: [40, 76], t: -50, th: 10, sh: 95, ...UNTEN }, { ...STEH, ...RACK }),
  snatch: fig("Snatch", "Unten", "Oben", ["gesaess", "schultern", "ruecken"],
    { p: [40, 76], t: -50, th: 10, sh: 95, ...UNTEN }, { ...STEH, ...HOCH }),
  "man-maker": fig("Man Maker", "Stütz", "Oben", ["ganz"],
    { p: SP, ...STUETZ, ua: 90, fa: 90 }, { ...STEH, ...HOCH }),

  // ===== Rudern =====
  "rudern-einarmig": fig("Einarmiges Rudern", "Gestreckt", "Gezogen", ["ruecken", "bizeps"],
    { p: [42, 66], t: -22, th: 100, sh: 82, ua: 90, fa: 90, ua2: 78, fa2: 82 },
    { p: [42, 66], t: -22, th: 100, sh: 82, ua: 168, fa: 95, ua2: 78, fa2: 82 },
    (z) => z.a2 ? [dick(z.a2[0] - 14, z.a2[1] + 4, z.a2[0] + 12, z.a2[1] + 4, 5), dick(z.a2[0] - 8, z.a2[1] + 4, z.a2[0] - 8, 113, 2)] : []),
  "rudern-vorgebeugt": fig("Vorgebeugtes Rudern", "Gestreckt", "Gezogen", ["ruecken", "bizeps"],
    { p: [40, 68], t: -28, th: 100, sh: 82, ua: 92, fa: 92 }, { p: [40, 68], t: -28, th: 100, sh: 82, ua: 165, fa: 95 }),
  pendlay: fig("Pendlay Row", "Boden", "Gezogen", ["ruecken", "bizeps"],
    { p: [38, 70], t: -8, th: 100, sh: 82, ua: 92, fa: 92 }, { p: [38, 70], t: -8, th: 100, sh: 82, ua: 165, fa: 95 }),
  "rudern-brust": fig("Brustgestütztes Rudern", "Gestreckt", "Gezogen", ["ruecken", "bizeps"],
    { p: [38, 80], t: -44, th: 96, sh: 88, ua: 92, fa: 92 }, { p: [38, 80], t: -44, th: 96, sh: 88, ua: 160, fa: 95 },
    (z) => [dick(z.s[0] + 2, z.s[1] - 3, z.s[0] + 14, z.s[1] + 32, 7), dick(z.s[0] + 14, z.s[1] + 32, z.s[0] + 14, 113, 2)]),

  // ===== Arme =====
  curl: fig("Bizeps-Curl", "Unten", "Oben", ["bizeps", "unterarme"],
    { ...STEH, ...UNTEN }, { ...STEH, ua: 95, fa: -75 }),
  "curl-konzentration": fig("Konzentrations-Curl", "Unten", "Oben", ["bizeps"],
    { p: [50, 84], t: -52, th: 0, sh: 90, ua: 98, fa: 100 }, { p: [50, 84], t: -52, th: 0, sh: 90, ua: 98, fa: -80 },
    (z) => [dick(z.p[0] - 12, z.p[1] + 6, z.p[0] + 20, z.p[1] + 6, 4), dick(z.p[0] + 4, z.p[1] + 6, z.p[0] + 4, 113, 2)]),
  "curl-schraeg": fig("Schrägbank-Curl", "Unten", "Oben", ["bizeps"],
    { p: [60, 88], t: -125, th: 15, sh: 90, ua: 90, fa: 92 }, { p: [60, 88], t: -125, th: 15, sh: 90, ua: 90, fa: -60 }, (z) => bankschraeg(z)),
  "curl-preacher": fig("Preacher Curl", "Unten", "Oben", ["bizeps"],
    { ...SIT, ua: 40, fa: 75 }, { ...SIT, ua: 40, fa: -105 },
    (z) => [...sitzfl(z, false), dick(z.s[0] + 4, z.s[1] + 6, z.s[0] + 22, z.s[1] + 30, 6), dick(z.s[0] + 22, z.s[1] + 30, z.s[0] + 22, 113, 2)]),
  "trizeps-ueberkopf-frei": fig("Trizepsstrecken über Kopf", "Gebeugt", "Gestreckt", ["trizeps"],
    { ...STEH, ua: -90, fa: 112 }, { ...STEH, ...HOCH }),
  "trizeps-kickback-frei": fig("Trizeps Kickback", "Gebeugt", "Gestreckt", ["trizeps"],
    { p: [44, 72], t: -25, th: 100, sh: 82, ua: 155, fa: 92 }, { p: [44, 72], t: -25, th: 100, sh: 82, ua: 155, fa: 155 }),
  skullcrusher: fig("Skull Crusher", "Gebeugt", "Gestreckt", ["trizeps"],
    { p: LP, ...LIEGE, ua: -90, fa: -175 }, { p: LP, ...LIEGE, ...HOCH }, (z) => bankflach(z)),
  handgelenk: fig("Handgelenk-Curl", "Unten", "Oben", ["unterarme"],
    { ...SIT, t: -55, ua: 100, fa: 5 }, { ...SIT, t: -55, ua: 100, fa: -30 }, (z) => sitzfl(z, false)),

  // ===== Tragen =====
  "gehen-seite": fig("Farmer's Walk", "Schritt", "Schritt", ["unterarme", "rumpf", "nacken"],
    { p: [56, 72], t: -90, th: 108, sh: 92, th2: 72, sh2: 90, ...UNTEN }, { p: [56, 72], t: -90, th: 72, sh: 90, th2: 108, sh2: 92, ...UNTEN }),
  "gehen-rack": fig("Rack Carry", "Schritt", "Schritt", ["rumpf", "schultern", "nacken"],
    { p: [56, 72], t: -90, th: 108, sh: 92, th2: 72, sh2: 90, ...RACK }, { p: [56, 72], t: -90, th: 72, sh: 90, th2: 108, sh2: 92, ...RACK }),
  "gehen-ueber-kopf": fig("Overhead Carry", "Schritt", "Schritt", ["schultern", "rumpf"],
    { p: [56, 72], t: -90, th: 108, sh: 92, th2: 72, sh2: 90, ...HOCH }, { p: [56, 72], t: -90, th: 72, sh: 90, th2: 108, sh2: 92, ...HOCH }),

  // ===== Rumpf mit Gewicht, Karate =====
  woodchopper: fig("Woodchopper", "Oben", "Unten", ["rumpf", "schultern"],
    { ...STEH, ua: -125, fa: -125 }, { p: [52, 80], t: -62, th: 50, sh: 95, ua: 68, fa: 78 }),
  "woodchopper-kabel": fig("Woodchopper am Kabel", "Oben", "Unten", ["rumpf", "schultern"],
    { ...STEH, ua: -125, fa: -125, seil: [10, 6] }, { p: [52, 80], t: -62, th: 50, sh: 95, ua: 68, fa: 78, seil: [10, 6] }),
  "pallof-press": fig("Pallof Press", "Brust", "Gestreckt", ["rumpf", "schultern"],
    { p: [60, 72], t: -90, th: 80, sh: 90, th2: 100, sh2: 90, ua: 45, fa: -105, seil: [8, 40] },
    { p: [60, 72], t: -90, th: 80, sh: 90, th2: 100, sh2: 90, ua: 2, fa: 2, seil: [8, 40] }),
  "medizinball-wurf": fig("Medizinball-Rotationswurf", "Ausholen", "Wurf", ["rumpf", "schultern", "gesaess"],
    { p: [54, 76], t: -88, th: 80, sh: 95, th2: 100, sh2: 90, ua: 120, fa: 100 },
    { p: [54, 76], t: -88, th: 80, sh: 95, th2: 100, sh2: 90, ua: -2, fa: -2 },
    (z, o) => wand(Math.max(z.a?.[0] ?? 0, o.a?.[0] ?? 0) + 14)),
  "band-schlag": fig("Gummiband-Schlag gegen Widerstand", "Ausholen", "Schlag", ["schultern", "brust", "trizeps"],
    { p: [56, 76], t: -90, th: 70, sh: 98, th2: 110, sh2: 85, ua: 60, fa: -140, seil: [6, 50] },
    { p: [56, 76], t: -90, th: 70, sh: 98, th2: 110, sh2: 85, ua: -3, fa: -3, seil: [6, 50] }),
  "ab-rollout": fig("Ab-Rollout", "Knien", "Gestreckt", ["rumpf", "schultern"],
    { p: [44, 90], t: -50, th: 90, sh: 172, ua: 80, fa: 85 },
    { p: [44, 90], t: -10, th: 90, sh: 172, ua: 72, fa: 85 },
    (z) => z.a ? [[z.a[0], z.a[1] + 8, z.a[0], z.a[1] + 8, 14]] : []),
};

// Name der Übung (alle Geräte) → Figur. Mit Gerät davor (`gerät|Name`) gilt der Eintrag nur dort und geht vor.
export const FREI_BILD: Record<string, string> = {
  // Körpergewicht
  "Knieliegestütz": "knie-liegestuetz", "Pike-Liegestütz": "pike", "Füße erhöhte Liegestütze": "liegestuetz-erhoeht",
  "Diamant-Liegestütz": "liegestuetz", "Breite Liegestütze": "liegestuetz", "Faust-Liegestütze auf den Knöcheln": "liegestuetz", "Explosive Liegestütze mit Abdruck": "liegestuetz",
  "Dips am Stuhl": "dips-stuhl", "Dips am Barren": "dips-barren", "Trizeps-Dips mit Gewicht": "dips-barren",
  "Klimmzug": "klimmzug", "Klimmzug im Untergriff": "klimmzug", "Rudern unter dem Tisch": "rudern-tisch",
  "Kniebeuge": "kniebeuge", "langhantel|Kniebeuge": "kniebeuge-lang", "Kniebeuge mit Hanteln": "kniebeuge-hanteln",
  "Sumo-Kniebeuge": "sumo-kniebeuge", "Sprungkniebeuge": "sprung-kniebeuge", "Box Jump": "box-jump", "Pistol Squat (mit Hilfe)": "pistol", "Wandsitz": "wandsitz",
  "Box Squat": "kniebeuge-lang", "Pause Squat": "kniebeuge-lang", "Frontkniebeuge": "frontkniebeuge", "Zercher Squat": "frontkniebeuge", "Double Front Squat": "goblet-squat",
  "Overhead Squat": "overhead-squat",
  "Step-up": "step-up", "langhantel|Step-up": "step-up-lang",
  "Ausfallschritt": "ausfallschritt", "langhantel|Ausfallschritt": "ausfall-lang", "Rückwärts-Ausfallschritt": "ausfallschritt", "langhantel|Rückwärts-Ausfallschritt": "ausfall-lang",
  "Walking Lunges": "ausfallschritt", "langhantel|Split Squat": "ausfall-lang", "Seitlicher Ausfallschritt": "seitlicher-ausfall", "Cossack Squat": "seitlicher-ausfall",
  "Bulgarian Split Squat": "bulgarian", "langhantel|Bulgarian Split Squat": "bulgarian-lang", "Sprung-Ausfallschritt": "sprung-ausfall",
  "Glute Bridge": "glute-bridge", "Glute Bridge mit Hantel": "glute-bridge", "Hip Bridge": "glute-bridge", "Einbeinige Glute Bridge": "glute-bridge-einbeinig",
  "Hip Thrust": "hip-thrust", "Hip Thrust (Schulter erhöht)": "hip-thrust",
  "Wadenheben": "wadenheben", "Wadenheben stehend": "wadenheben", "Einbeiniges Wadenheben": "wadenheben-einbeinig", "Hüftbeuger-Heben im Stand": "huefte-heben",
  "Superman": "superman", "Bird Dog": "bird-dog", "Plank": "plank", "Plank mit Schulter-Tap": "plank-tap", "Seitstütz": "seitstuetz", "Seitstütz mit Beinheben": "seitstuetz-bein",
  "Hollow Hold": "hollow", "Crunch": "crunch", "Bicycle Crunch": "bicycle", "Russian Twist": "russian-twist", "Beinheben liegend": "beinheben-liegend", "Beinheben hängend": "beinheben-haengend",
  "Bergsteiger": "bergsteiger", "Dead Bug": "dead-bug", "Burpee": "burpee", "Hampelmann": "hampelmann", "Skater": "skater", "Inchworm": "inchworm", "Bärengang": "baerengang",
  "Good Morning": "good-morning", "Reverse Snow Angel": "snow-angel", "Handstand an der Wand halten": "handstand", "Kiba-Dachi-Halten mit Gewicht": "kiba-dachi",
  // Hanteln und Kettlebell
  "Kreuzheben": "kreuzheben", "Sumo-Kreuzheben": "kreuzheben", "Sumo Deadlift": "kreuzheben", "Defizit-Kreuzheben": "kreuzheben", "Rack Pull": "rack-pull",
  "Steifbeiniges Kreuzheben": "rumaenisches-kreuzheben", "Einbeiniges Rumänisches Kreuzheben": "rdl-einbeinig",
  "Bankdrücken": "bankdruecken", "Bankdrücken im Neutralgriff": "bankdruecken", "Enges Bankdrücken": "bankdruecken", "Schrägbankdrücken": "schraegbankdruecken",
  "Negativ-Bankdrücken": "bankdruecken-negativ", "Negativ-Schrägbankdrücken": "bankdruecken-negativ", "Floor Press": "floor-press",
  "Fliegende": "fliegende", "Schrägbank-Fliegende": "fliegende-schraeg", "Pullover": "pullover", "Renegade Row": "renegade-row",
  "Landmine Press": "landmine-press", "Landmine Rotation": "landmine-rotation",
  "Schulterdrücken sitzend": "schulterdruecken-sitzend", "Sitzendes Drücken": "schulterdruecken-sitzend", "Nackendrücken": "schulterdruecken-sitzend",
  "Schulterdrücken stehend": "schulterdruecken-stehend", "Einarmiges Drücken im Stand mit Gegenrotation": "schulterdruecken-stehend", "Bottoms-up Press": "schulterdruecken-stehend",
  "Push Press": "push-press", "Arnold Press": "arnold-press",
  "Seitheben": "seitheben", "Vorgebeugtes Seitheben": "seitheben-vorgebeugt", "Y-Raise": "y-raise", "Frontheben": "frontheben", "Aufrechtes Rudern": "aufrechtes-rudern-frei", "Shrugs": "shrugs",
  "Halo": "halo", "Around the World": "around-the-world", "Slingshot": "around-the-world", "Figure 8": "figure-8", "Windmill": "windmill", "Bent Press": "windmill",
  "Thruster": "thruster", "Man Maker": "man-maker",
  "Clean": "clean", "Double Clean": "clean", "Power Clean": "clean", "Hang Clean": "clean", "Clean & Jerk": "clean-press", "Snatch": "snatch", "Half Snatch": "snatch",
  "Einarmiges Rudern": "rudern-einarmig", "Rudern einarmig": "rudern-einarmig", "Vorgebeugtes Rudern": "rudern-vorgebeugt", "Yates Row": "rudern-vorgebeugt", "T-Bar Row": "rudern-vorgebeugt",
  "Gorilla Row": "rudern-vorgebeugt", "Pendlay Row": "pendlay", "Brustgestütztes Rudern": "rudern-brust",
  "Bizeps-Curl": "curl", "Hammer-Curl": "curl", "Zottman Curl": "curl", "Reverse Curl": "curl", "Konzentrations-Curl": "curl-konzentration", "Schrägbank-Curl": "curl-schraeg", "Preacher Curl": "curl-preacher",
  "Trizepsdrücken über Kopf": "trizeps-ueberkopf-frei", "Trizepsstrecken über Kopf": "trizeps-ueberkopf-frei", "Trizeps Kickback": "trizeps-kickback-frei",
  "Skull Crusher": "skullcrusher", "Französisches Trizepsdrücken": "skullcrusher", "JM Press": "skullcrusher",
  "Handgelenk-Curl": "handgelenk", "Unterarmcurls mit Hantel": "handgelenk",
  "Farmer's Walk": "gehen-seite", "Suitcase Carry": "gehen-seite", "Rack Carry": "gehen-rack", "Overhead Carry": "gehen-ueber-kopf",
  "Woodchopper": "woodchopper", "Woodchopper am Kabel": "woodchopper-kabel", "Pallof Press": "pallof-press", "Medizinball-Rotationswurf an die Wand": "medizinball-wurf",
  "Gummiband-Schlag gegen Widerstand": "band-schlag", "Ab-Rollout": "ab-rollout",
  "Swing beidhändig": "kettlebell-swing", "Halber Türkischer Aufstieg": "tuerkischer-aufstieg",
};

// Figur für eine Übung: erst Gerät + Name, dann nur der Name
export const freiBild = (geraet: string, name: string): string | null => FREI_BILD[`${geraet}|${name}`] ?? FREI_BILD[name] ?? null;
