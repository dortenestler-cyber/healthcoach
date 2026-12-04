// Figuren für Maschinen- und Kabelübungen: Gelenkpunkte wie in UebungsBild.tsx, hier aus Winkeln gerechnet.
// Seitenansicht nach rechts, viewBox 120 × 120. Winkel in Grad: 0 = nach rechts, 90 = nach unten, -90 = nach oben.
// Maschinenteile (m) sind Linien [x1, y1, x2, y2, Breite], das Seil (seil) führt vom Umlenkpunkt zur Hand (oder zum Fuß).
// Gerätezuordnung je Übung steht in lib/uebungenKatalog.ts (MASCHINEN_BILD).

export type P = [number, number];
export type Teil = [number, number, number, number, number?];
export type Pose = { h: P; s: P; p: P; k: P; f: P; e?: P; a?: P; e2?: P; a2?: P; k2?: P; f2?: P; bell?: P; bell2?: P; m?: Teil[]; seil?: P; seilFuss?: boolean };
export type FigurDaten = { name: string; a: Pose; b: Pose; la: string; lb: string; muskeln: string[]; halten?: boolean };

const rad = (d: number) => (d * Math.PI) / 180;
const v = (o: P, d: number, l: number): P => [Math.round((o[0] + l * Math.cos(rad(d))) * 10) / 10, Math.round((o[1] + l * Math.sin(rad(d))) * 10) / 10];

type Q = {
  p: P; t: number; th: number; sh: number; // Becken, Rumpf-, Oberschenkel-, Unterschenkelwinkel
  ua?: number; fa?: number; // Oberarm, Unterarm (ohne = Arme nicht gezeichnet)
  th2?: number; sh2?: number; // zweites Bein
  hk?: number; // Kopfrichtung (sonst wie der Rumpf)
  seil?: P; seilFuss?: boolean;
  f?: P; // Fuß von Hand setzen (z. B. Zehenstand)
  m?: (z: Pose) => Teil[];
};
const BODEN: Teil = [4, 113, 116, 113, 2.5];
const bau = (q: Q): Pose => {
  const s = v(q.p, q.t, 34);
  const h = v(s, q.hk ?? q.t, 14);
  const k = v(q.p, q.th, 22);
  const f = q.f ?? v(k, q.sh, 20);
  const z: Pose = { h, s, p: q.p, k, f };
  if (q.ua !== undefined && q.fa !== undefined) { z.e = v(s, q.ua, 16); z.a = v(z.e, q.fa, 16); }
  if (q.th2 !== undefined && q.sh2 !== undefined) { z.k2 = v(q.p, q.th2, 22); z.f2 = v(z.k2, q.sh2, 20); }
  if (q.seil) { z.seil = q.seil; z.seilFuss = q.seilFuss; }
  z.m = [BODEN, ...(q.m ? q.m(z) : [])];
  return z;
};

const griff = (a?: P): Teil[] => (a ? [[a[0], a[1] - 6, a[0], a[1] + 6, 2.5]] : []);
const stange = (a?: P): Teil[] => (a ? [[a[0] - 9, a[1], a[0] + 9, a[1], 3]] : []);
// Sitz mit Lehne links: Becken bei p
const sitz = (p: P, lehne = -95): Teil[] => {
  const o = v(p, lehne, 46);
  return [[p[0] - 12, p[1] + 5, p[0] + 26, p[1] + 5, 4], [p[0] - 9, p[1] + 5, o[0] - 9, o[1], 4], [p[0] + 4, p[1] + 5, p[0] + 4, 113, 2]];
};
// Bank für liegende Übungen
const bank = (x1: number, x2: number, y: number): Teil[] => [[x1, y, x2, y, 4], [x1 + 8, y, x1 + 8, 113, 2], [x2 - 8, y, x2 - 8, 113, 2]];
const schiene = (x: number): Teil[] => [[x, 8, x, 113, 2]];

const STEH: P = [56, 72];
const steh = (ov: Partial<Q>): Pose => bau({ p: STEH, t: -92, th: 90, sh: 90, ...ov });

export const MASCHINEN_FIGUREN: Record<string, FigurDaten> = {
  // ----- Brust -----
  brustpresse: {
    name: "Brustpresse", la: "Start", lb: "Gedrückt", muskeln: ["brust", "trizeps", "schultern"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 70, fa: -25, m: (z) => [...sitz([44, 88]), ...griff(z.a)] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 3, fa: 0, m: (z) => [...sitz([44, 88]), ...griff(z.a)] }),
  },
  schraegpresse: {
    name: "Schrägbank-Brustpresse", la: "Start", lb: "Gedrückt", muskeln: ["brust", "schultern", "trizeps"],
    a: bau({ p: [44, 90], t: -125, th: 0, sh: 90, ua: 60, fa: -45, m: (z) => [...sitz([44, 90], -125), ...griff(z.a)] }),
    b: bau({ p: [44, 90], t: -125, th: 0, sh: 90, ua: -35, fa: -35, m: (z) => [...sitz([44, 90], -125), ...griff(z.a)] }),
  },
  butterfly: {
    name: "Butterfly", la: "Offen", lb: "Zusammen", muskeln: ["brust", "schultern"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 150, fa: -20, m: (z) => [...sitz([44, 88]), [z.e![0], z.e![1] - 8, z.e![0], z.e![1] + 8, 4]] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 10, fa: 0, m: (z) => [...sitz([44, 88]), [z.e![0], z.e![1] - 8, z.e![0], z.e![1] + 8, 4]] }),
  },
  "reverse-butterfly": {
    name: "Reverse Butterfly", la: "Vorn", lb: "Zurück", muskeln: ["schultern", "ruecken", "nacken"],
    a: bau({ p: [40, 88], t: -78, th: 0, sh: 90, ua: -5, fa: 0, m: (z) => [...sitz([40, 88], -78).slice(0, 1), [58, 40, 58, 70, 5], ...griff(z.a)] }),
    b: bau({ p: [40, 88], t: -78, th: 0, sh: 90, ua: 160, fa: 175, m: (z) => [[28, 93, 66, 93, 4], [58, 40, 58, 70, 5], ...griff(z.a)] }),
  },
  "smith-bankdruecken": {
    name: "Bankdrücken an der Smith-Maschine", la: "Brust", lb: "Gedrückt", muskeln: ["brust", "trizeps", "schultern"],
    a: bau({ p: [62, 76], t: 180, th: 35, sh: 95, ua: -62, fa: -92, hk: 178, m: (z) => [...bank(8, 74, 82), ...schiene(88), [z.a![0], z.a![1], 88, z.a![1], 2], [z.a![0], z.a![1], z.a![0], z.a![1], 7]] }),
    b: bau({ p: [62, 76], t: 180, th: 35, sh: 95, ua: -90, fa: -90, hk: 178, m: (z) => [...bank(8, 74, 82), ...schiene(88), [z.a![0], z.a![1], 88, z.a![1], 2], [z.a![0], z.a![1], z.a![0], z.a![1], 7]] }),
  },
  // ----- Schultern -----
  schulterpresse: {
    name: "Schulterpresse", la: "Start", lb: "Oben", muskeln: ["schultern", "trizeps"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 80, fa: -75, m: (z) => [...sitz([44, 88]), ...griff(z.a)] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: -80, fa: -92, m: (z) => [...sitz([44, 88]), ...griff(z.a)] }),
  },
  "seitheben-maschine": {
    name: "Seitheben an der Maschine", la: "Unten", lb: "Oben", muskeln: ["schultern"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 80, fa: 80, m: (z) => [...sitz([44, 88]), [z.e![0] + 4, z.e![1] - 5, z.e![0] + 4, z.e![1] + 7, 5]] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 5, fa: 5, m: (z) => [...sitz([44, 88]), [z.e![0] + 3, z.e![1] - 6, z.e![0] + 3, z.e![1] + 6, 5]] }),
  },
  "smith-schulterdruecken": {
    name: "Schulterdrücken an der Smith-Maschine", la: "Start", lb: "Oben", muskeln: ["schultern", "trizeps"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 80, fa: -75, m: (z) => [...sitz([44, 88]), ...schiene(88), [z.a![0], z.a![1], 88, z.a![1], 2], [z.a![0], z.a![1], z.a![0], z.a![1], 7]] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: -80, fa: -92, m: (z) => [...sitz([44, 88]), ...schiene(88), [z.a![0], z.a![1], 88, z.a![1], 2], [z.a![0], z.a![1], z.a![0], z.a![1], 7]] }),
  },
  // ----- Rücken -----
  latzug: {
    name: "Latzug", la: "Oben", lb: "Zur Brust", muskeln: ["ruecken", "bizeps"],
    a: bau({ p: [48, 88], t: -88, th: 0, sh: 90, ua: -70, fa: -85, seil: [64, 6], m: (z) => [...sitz([48, 88]), [z.p[0] + 12, z.p[1] - 10, z.p[0] + 26, z.p[1] - 10, 4], ...stange(z.a)] }),
    b: bau({ p: [48, 88], t: -98, th: 0, sh: 90, ua: 100, fa: -55, seil: [64, 6], m: (z) => [...sitz([48, 88], -98), [z.p[0] + 12, z.p[1] - 10, z.p[0] + 26, z.p[1] - 10, 4], ...stange(z.a)] }),
  },
  "rudern-maschine": {
    name: "Rudern sitzend", la: "Gestreckt", lb: "Gezogen", muskeln: ["ruecken", "bizeps"],
    a: bau({ p: [40, 88], t: -75, th: -8, sh: 70, ua: -2, fa: 2, m: (z) => [...sitz([40, 88], -80), [86, 72, 86, 113, 3], ...griff(z.a)] }),
    b: bau({ p: [40, 88], t: -95, th: -8, sh: 70, ua: 158, fa: 8, m: (z) => [...sitz([40, 88], -95), [86, 72, 86, 113, 3], ...griff(z.a)] }),
  },
  "rudern-brust": {
    name: "Rudern brustgestützt", la: "Gestreckt", lb: "Gezogen", muskeln: ["ruecken", "bizeps"],
    a: bau({ p: [36, 90], t: -62, th: 0, sh: 90, ua: 55, fa: 70, m: (z) => [[22, 95, 54, 95, 4], [z.s[0] + 12, z.s[1] - 10, z.s[0] + 12, z.s[1] + 14, 6], ...griff(z.a)] }),
    b: bau({ p: [36, 90], t: -62, th: 0, sh: 90, ua: 150, fa: 100, m: (z) => [[22, 95, 54, 95, 4], [z.s[0] + 12, z.s[1] - 10, z.s[0] + 12, z.s[1] + 14, 6], ...griff(z.a)] }),
  },
  "assist-klimmzug": {
    name: "Assistierter Klimmzug", la: "Hängen", lb: "Oben", muskeln: ["ruecken", "bizeps"],
    a: bau({ p: [58, 84], t: -90, th: 90, sh: 180, ua: -90, fa: -90, m: (z) => [[40, 14, 76, 14, 3], [z.k[0] - 8, z.k[1] + 5, z.k[0] + 8, z.k[1] + 5, 4], [z.k[0], z.k[1] + 5, z.k[0], 113, 3]] }),
    b: bau({ p: [58, 70], t: -90, th: 90, sh: 180, ua: -125, fa: -50, m: (z) => [[40, 14, 76, 14, 3], [z.k[0] - 8, z.k[1] + 5, z.k[0] + 8, z.k[1] + 5, 4], [z.k[0], z.k[1] + 5, z.k[0], 113, 3]] }),
  },
  pullover: {
    name: "Pullover-Maschine", la: "Oben", lb: "Unten", muskeln: ["ruecken", "brust"],
    a: bau({ p: [44, 88], t: -95, th: 0, sh: 90, ua: -125, fa: -155, m: (z) => [...sitz([44, 88]), [z.e![0] + 2, z.e![1] - 6, z.e![0] + 2, z.e![1] + 6, 5]] }),
    b: bau({ p: [44, 88], t: -95, th: 0, sh: 90, ua: 55, fa: 70, m: (z) => [...sitz([44, 88]), [z.e![0] - 3, z.e![1] - 6, z.e![0] - 3, z.e![1] + 6, 5]] }),
  },
  rueckenstrecker: {
    name: "Rückenstrecker", la: "Vorgebeugt", lb: "Aufgerichtet", muskeln: ["ruecken", "gesaess", "beinbeuger"],
    a: bau({ p: [44, 88], t: -52, th: 0, sh: 90, ua: 80, fa: 30, hk: -52, m: (z) => [[30, 93, 66, 93, 4], [z.s[0] - 9, z.s[1] - 3, z.p[0] - 9, z.p[1] - 3, 5]] }),
    b: bau({ p: [44, 88], t: -100, th: 0, sh: 90, ua: 80, fa: 30, m: (z) => [[30, 93, 66, 93, 4], [z.s[0] - 9, z.s[1] - 3, z.p[0] - 9, z.p[1] - 3, 5]] }),
  },
  "smith-rudern": {
    name: "Rudern an der Smith-Maschine", la: "Unten", lb: "Gezogen", muskeln: ["ruecken", "bizeps"],
    a: steh({ t: -28, th: 105, sh: 85, ua: 100, fa: 90, p: [44, 74], m: (z) => [...schiene(86), [z.a![0], z.a![1], 86, z.a![1], 2], [z.a![0], z.a![1], z.a![0], z.a![1], 7]] }),
    b: steh({ t: -28, th: 105, sh: 85, ua: 160, fa: 95, p: [44, 74], m: (z) => [...schiene(86), [z.a![0], z.a![1], 86, z.a![1], 2], [z.a![0], z.a![1], z.a![0], z.a![1], 7]] }),
  },
  // ----- Arme -----
  "curl-maschine": {
    name: "Bizeps-Curl", la: "Gestreckt", lb: "Gebeugt", muskeln: ["bizeps", "unterarme"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 55, fa: 60, m: (z) => [...sitz([44, 88]), [z.s[0] + 8, z.s[1] + 14, z.s[0] + 26, z.s[1] + 38, 5], ...griff(z.a)] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 55, fa: -100, m: (z) => [...sitz([44, 88]), [z.s[0] + 8, z.s[1] + 14, z.s[0] + 26, z.s[1] + 38, 5], ...griff(z.a)] }),
  },
  "trizeps-maschine": {
    name: "Trizepspresse", la: "Gebeugt", lb: "Gestreckt", muskeln: ["trizeps"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 85, fa: -35, m: (z) => [...sitz([44, 88]), [z.e![0] - 7, z.e![1] - 6, z.e![0] - 7, z.e![1] + 6, 5], ...griff(z.a)] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 85, fa: 85, m: (z) => [...sitz([44, 88]), [z.e![0] - 7, z.e![1] - 6, z.e![0] - 7, z.e![1] + 6, 5], ...griff(z.a)] }),
  },
  "dip-maschine": {
    name: "Dip-Maschine", la: "Oben", lb: "Gedrückt", muskeln: ["trizeps", "brust", "schultern"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 120, fa: -20, m: (z) => [...sitz([44, 88]), ...griff(z.a)] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 95, fa: 95, m: (z) => [...sitz([44, 88]), ...griff(z.a)] }),
  },
  "curl-kabel": {
    name: "Bizeps-Curl am Kabel", la: "Gestreckt", lb: "Gebeugt", muskeln: ["bizeps", "unterarme"],
    a: steh({ ua: 95, fa: 35, seil: [94, 112], m: (z) => stange(z.a) }),
    b: steh({ ua: 95, fa: -105, seil: [94, 112], m: (z) => stange(z.a) }),
  },
  "trizeps-druecken": {
    name: "Trizepsdrücken", la: "Gebeugt", lb: "Gestreckt", muskeln: ["trizeps"],
    a: steh({ t: -95, ua: 100, fa: -30, seil: [62, 6], m: (z) => stange(z.a) }),
    b: steh({ t: -95, ua: 100, fa: 90, seil: [62, 6], m: (z) => stange(z.a) }),
  },
  "trizeps-ueberkopf": {
    name: "Trizepsstrecken über Kopf", la: "Gebeugt", lb: "Gestreckt", muskeln: ["trizeps"],
    a: steh({ ua: -80, fa: 150, seil: [8, 100], m: (z) => stange(z.a) }),
    b: steh({ ua: -80, fa: -75, seil: [8, 100], m: (z) => stange(z.a) }),
  },
  "trizeps-kickback": {
    name: "Trizeps Kickback", la: "Gebeugt", lb: "Gestreckt", muskeln: ["trizeps"],
    a: steh({ t: -32, th: 105, sh: 85, p: [44, 74], ua: 172, fa: 95, seil: [100, 104], m: (z) => griff(z.a) }),
    b: steh({ t: -32, th: 105, sh: 85, p: [44, 74], ua: 172, fa: 175, seil: [100, 104], m: (z) => griff(z.a) }),
  },
  // ----- Beine -----
  beinpresse: {
    name: "Beinpresse", la: "Gebeugt", lb: "Gestreckt", muskeln: ["quads", "gesaess", "beinbeuger"],
    a: bau({ p: [46, 92], t: -148, th: -68, sh: 18, m: (z) => [[40, 100, 112, 62, 3], [z.f[0] - 5, z.f[1] - 10, z.f[0] + 5, z.f[1] + 10, 5]] }),
    b: bau({ p: [46, 92], t: -148, th: -38, sh: -38, m: (z) => [[40, 100, 112, 62, 3], [z.f[0] - 6, z.f[1] - 9, z.f[0] + 6, z.f[1] + 9, 5]] }),
  },
  wadenpresse: {
    name: "Wadenpresse an der Beinpresse", la: "Fersen tief", lb: "Zehenstand", muskeln: ["waden"],
    a: bau({ p: [46, 92], t: -148, th: -38, sh: -38, m: (z) => [[40, 100, 112, 62, 3], [z.f[0] - 6, z.f[1] - 9, z.f[0] + 6, z.f[1] + 9, 5]] }),
    b: bau({ p: [46, 92], t: -148, th: -38, sh: -38, f: [88, 63], m: (z) => [[40, 100, 112, 62, 3], [z.f[0] - 6, z.f[1] - 9, z.f[0] + 6, z.f[1] + 9, 5]] }),
  },
  hackenschmidt: {
    name: "Hackenschmidt-Kniebeuge", la: "Stand", lb: "Unten", muskeln: ["quads", "gesaess"],
    a: bau({ p: [50, 72], t: -108, th: 90, sh: 90, m: (z) => [[z.p[0] - 9, z.p[1] + 12, z.s[0] - 9, z.s[1] - 8, 5], [34, 113, 70, 113, 4]] }),
    b: bau({ p: [38, 90], t: -108, th: 25, sh: 90, f: [56, 112], m: (z) => [[z.p[0] - 9, z.p[1] + 12, z.s[0] - 9, z.s[1] - 8, 5], [34, 113, 70, 113, 4]] }),
  },
  "smith-kniebeuge": {
    name: "Kniebeuge an der Smith-Maschine", la: "Stand", lb: "Unten", muskeln: ["quads", "gesaess", "beinbeuger"],
    a: bau({ p: [56, 72], t: -92, th: 90, sh: 90, ua: -60, fa: 150, m: (z) => [...schiene(24), [z.s[0] - 3, z.s[1] - 3, 24, z.s[1] - 3, 2], [z.s[0] - 3, z.s[1] - 3, z.s[0] - 3, z.s[1] - 3, 7]] }),
    b: bau({ p: [44, 88], t: -62, th: -10, sh: 90, f: [62, 112], ua: -60, fa: 150, m: (z) => [...schiene(24), [z.s[0] - 3, z.s[1] - 3, 24, z.s[1] - 3, 2], [z.s[0] - 3, z.s[1] - 3, z.s[0] - 3, z.s[1] - 3, 7]] }),
  },
  beinstrecker: {
    name: "Beinstrecker", la: "Gebeugt", lb: "Gestreckt", muskeln: ["quads"],
    a: bau({ p: [44, 86], t: -92, th: 0, sh: 90, m: (z) => [...sitz([44, 86]), [z.f[0] + 3, z.f[1] - 8, z.f[0] + 3, z.f[1] + 4, 5]] }),
    b: bau({ p: [44, 86], t: -92, th: 0, sh: 0, m: (z) => [...sitz([44, 86]), [z.f[0] + 3, z.f[1] - 8, z.f[0] + 3, z.f[1] + 4, 5]] }),
  },
  "beinbeuger-sitzend": {
    name: "Beinbeuger sitzend", la: "Gestreckt", lb: "Gebeugt", muskeln: ["beinbeuger", "waden"],
    a: bau({ p: [44, 86], t: -92, th: 0, sh: 0, m: (z) => [...sitz([44, 86]), [z.k[0] + 6, z.k[1] - 6, z.k[0] + 6, z.k[1] - 1, 5], [z.f[0] - 2, z.f[1] + 4, z.f[0] + 10, z.f[1] + 4, 5]] }),
    b: bau({ p: [44, 86], t: -92, th: 0, sh: 105, m: (z) => [...sitz([44, 86]), [z.k[0] + 6, z.k[1] - 6, z.k[0] + 6, z.k[1] - 1, 5], [z.f[0] - 2, z.f[1] + 4, z.f[0] + 10, z.f[1] + 4, 5]] }),
  },
  "beinbeuger-liegend": {
    name: "Beinbeuger liegend", la: "Gestreckt", lb: "Gebeugt", muskeln: ["beinbeuger", "waden"],
    a: bau({ p: [58, 82], t: 180, th: 0, sh: 0, hk: 178, m: () => [[8, 88, 84, 88, 4], [14, 88, 14, 113, 2], [78, 88, 78, 113, 2]] }),
    b: bau({ p: [58, 82], t: 180, th: 0, sh: -105, hk: 178, m: () => [[8, 88, 84, 88, 4], [14, 88, 14, 113, 2], [78, 88, 78, 113, 2]] }),
  },
  adduktoren: {
    name: "Adduktoren", la: "Offen", lb: "Zusammen", muskeln: ["quads", "gesaess"],
    a: bau({ p: [44, 86], t: -92, th: -16, sh: 70, th2: 16, sh2: 100, m: (z) => sitz([44, 86]).concat([[z.k[0] + 6, z.k[1] - 6, z.k2![0] + 6, z.k2![1] + 6, 4]]) }),
    b: bau({ p: [44, 86], t: -92, th: 0, sh: 90, th2: 2, sh2: 92, m: () => sitz([44, 86]) }),
  },
  abduktoren: {
    name: "Abduktoren", la: "Zusammen", lb: "Offen", muskeln: ["gesaess"],
    a: bau({ p: [44, 86], t: -92, th: 0, sh: 90, th2: 2, sh2: 92, m: () => sitz([44, 86]) }),
    b: bau({ p: [44, 86], t: -92, th: -16, sh: 70, th2: 16, sh2: 100, m: (z) => sitz([44, 86]).concat([[z.k[0] + 6, z.k[1] - 6, z.k2![0] + 6, z.k2![1] + 6, 4]]) }),
  },
  "waden-sitzend": {
    name: "Wadenheben sitzend", la: "Fersen tief", lb: "Zehenstand", muskeln: ["waden"],
    a: bau({ p: [34, 88], t: -92, th: -3, sh: 90, f: [56, 108], m: (z) => [...sitz([34, 88]), [z.k[0] - 6, z.k[1] - 9, z.k[0] + 8, z.k[1] - 9, 5], [z.f[0] - 6, 110, z.f[0] + 14, 110, 4]] }),
    b: bau({ p: [34, 88], t: -92, th: -3, sh: 90, f: [58, 103], m: (z) => [...sitz([34, 88]), [z.k[0] - 6, z.k[1] - 9, z.k[0] + 8, z.k[1] - 9, 5], [56 - 6, 110, 56 + 14, 110, 4]] }),
  },
  "hip-thrust-maschine": {
    name: "Hip Thrust", la: "Unten", lb: "Oben", muskeln: ["gesaess", "beinbeuger"],
    a: bau({ p: [54, 100], t: -152, th: -22, sh: 95, m: (z) => [[14, 82, 40, 82, 5], [20, 82, 20, 113, 2], [z.p[0] - 4, z.p[1] - 8, z.p[0] + 20, z.p[1] - 14, 4]] }),
    b: bau({ p: [54, 84], t: -170, th: 12, sh: 95, m: (z) => [[14, 82, 40, 82, 5], [20, 82, 20, 113, 2], [z.p[0] - 2, z.p[1] - 6, z.p[0] + 26, z.p[1] - 6, 4]] }),
  },
  "gesaess-kickback": {
    name: "Glute Kickback", la: "Beine unten", lb: "Bein hinten", muskeln: ["gesaess", "beinbeuger"],
    a: bau({ p: [56, 72], t: -60, th: 90, sh: 90, th2: 55, sh2: 110, ua: 20, fa: 25, m: (z) => [[z.s[0] + 18, z.s[1] - 4, z.s[0] + 18, 113, 4], ...griff(z.a)] }),
    b: bau({ p: [56, 72], t: -60, th: 90, sh: 90, th2: 160, sh2: 165, ua: 20, fa: 25, m: (z) => [[z.s[0] + 18, z.s[1] - 4, z.s[0] + 18, 113, 4], ...griff(z.a)] }),
  },
  "gesaess-kickback-kabel": {
    name: "Glute Kickback am Kabel", la: "Bein vorn", lb: "Bein hinten", muskeln: ["gesaess", "beinbeuger"],
    a: bau({ p: [56, 72], t: -60, th: 90, sh: 90, th2: 55, sh2: 110, ua: 20, fa: 25, seil: [108, 100], seilFuss: true, m: (z) => [[z.s[0] + 18, z.s[1] - 4, z.s[0] + 18, 113, 4], ...griff(z.a)] }),
    b: bau({ p: [56, 72], t: -60, th: 90, sh: 90, th2: 160, sh2: 165, ua: 20, fa: 25, seil: [108, 100], seilFuss: true, m: (z) => [[z.s[0] + 18, z.s[1] - 4, z.s[0] + 18, 113, 4], ...griff(z.a)] }),
  },
  "huefte-abduktion-kabel": {
    name: "Hüftabduktion am Kabel", la: "Beine zusammen", lb: "Bein außen", muskeln: ["gesaess"],
    a: steh({ ua: 40, fa: 80, th2: 90, sh2: 92, seil: [100, 106], seilFuss: true, m: (z) => griff(z.a) }),
    b: steh({ ua: 40, fa: 80, th2: 62, sh2: 62, seil: [100, 106], seilFuss: true, m: (z) => griff(z.a) }),
  },
  // ----- Rumpf -----
  bauchpresse: {
    name: "Bauchpresse", la: "Aufrecht", lb: "Eingerollt", muskeln: ["rumpf"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 60, fa: -70, m: (z) => [...sitz([44, 88]), [z.s[0] + 10, z.s[1] - 6, z.s[0] + 10, z.s[1] + 12, 5]] }),
    b: bau({ p: [44, 88], t: -58, th: 0, sh: 90, ua: 60, fa: -70, hk: -40, m: (z) => [...sitz([44, 88]), [z.s[0] + 10, z.s[1] - 6, z.s[0] + 10, z.s[1] + 12, 5]] }),
  },
  rumpfrotation: {
    name: "Rumpfrotation", la: "Mitte", lb: "Gedreht", muskeln: ["rumpf"],
    a: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 55, fa: -15, m: (z) => [...sitz([44, 88]), [z.a![0] + 3, z.a![1] - 8, z.a![0] + 3, z.a![1] + 8, 5]] }),
    b: bau({ p: [44, 88], t: -92, th: 0, sh: 90, ua: 110, fa: 10, m: (z) => [...sitz([44, 88]), [z.a![0] + 3, z.a![1] - 8, z.a![0] + 3, z.a![1] + 8, 5]] }),
  },
  "kabel-crunch": {
    name: "Kabel-Crunch", la: "Aufrecht", lb: "Eingerollt", muskeln: ["rumpf"],
    a: bau({ p: [46, 88], t: -92, th: 90, sh: 180, ua: 60, fa: -135, seil: [60, 4], m: (z) => [[z.k[0] - 8, 113, z.k[0] + 8, 113, 6], [z.k[0] - 14, z.k[1] + 5, z.k[0] + 10, z.k[1] + 5, 3]] }),
    b: bau({ p: [46, 88], t: -38, th: 90, sh: 180, ua: 70, fa: -110, hk: -15, seil: [60, 4], m: (z) => [[z.k[0] - 8, 113, z.k[0] + 8, 113, 6], [z.k[0] - 14, z.k[1] + 5, z.k[0] + 10, z.k[1] + 5, 3]] }),
  },
  // ----- Kabel -----
  crossover: {
    name: "Cable Crossover", la: "Weit", lb: "Zusammen", muskeln: ["brust", "schultern"],
    a: steh({ t: -80, th: 95, sh: 85, th2: 75, sh2: 100, ua: -150, fa: -60, seil: [16, 8], m: (z) => griff(z.a) }),
    b: steh({ t: -80, th: 95, sh: 85, th2: 75, sh2: 100, ua: 40, fa: 10, seil: [16, 8], m: (z) => griff(z.a) }),
  },
  "kabel-fly-unten": {
    name: "Kabel-Fly von unten", la: "Unten", lb: "Oben", muskeln: ["brust", "schultern"],
    a: steh({ t: -88, th: 95, sh: 85, th2: 75, sh2: 100, ua: 105, fa: 90, seil: [14, 110], m: (z) => griff(z.a) }),
    b: steh({ t: -88, th: 95, sh: 85, th2: 75, sh2: 100, ua: -25, fa: -10, seil: [14, 110], m: (z) => griff(z.a) }),
  },
  "kabel-brustpressen": {
    name: "Kabel-Brustpressen", la: "Start", lb: "Gedrückt", muskeln: ["brust", "trizeps", "schultern"],
    a: steh({ t: -80, th: 95, sh: 85, th2: 70, sh2: 100, ua: 65, fa: -20, seil: [6, 50], m: (z) => griff(z.a) }),
    b: steh({ t: -80, th: 95, sh: 85, th2: 70, sh2: 100, ua: 5, fa: 0, seil: [6, 50], m: (z) => griff(z.a) }),
  },
  "kabel-rudern": {
    name: "Rudern am Kabel", la: "Gestreckt", lb: "Gezogen", muskeln: ["ruecken", "bizeps"],
    a: bau({ p: [34, 88], t: -72, th: -8, sh: 70, ua: -2, fa: 2, seil: [112, 72], m: (z) => [[8, 93, 56, 93, 4], [80, 72, 80, 113, 3], ...griff(z.a)] }),
    b: bau({ p: [34, 88], t: -95, th: -8, sh: 70, ua: 158, fa: 8, seil: [112, 72], m: (z) => [[8, 93, 56, 93, 4], [80, 72, 80, 113, 3], ...griff(z.a)] }),
  },
  "gerader-arm-zug": {
    name: "Straight-Arm Pulldown", la: "Oben", lb: "Unten", muskeln: ["ruecken", "trizeps"],
    a: steh({ t: -80, ua: -45, fa: -45, seil: [74, 6], m: (z) => griff(z.a) }),
    b: steh({ t: -80, ua: 70, fa: 70, seil: [74, 6], m: (z) => griff(z.a) }),
  },
  "face-pull": {
    name: "Face Pull", la: "Gestreckt", lb: "Zum Gesicht", muskeln: ["schultern", "nacken", "ruecken"],
    a: steh({ t: -95, th: 95, sh: 85, ua: -8, fa: -8, seil: [112, 42], m: (z) => griff(z.a) }),
    b: steh({ t: -95, th: 95, sh: 85, ua: 172, fa: -10, seil: [112, 42], m: (z) => griff(z.a) }),
  },
  "reverse-fly-kabel": {
    name: "Reverse Fly am Kabel", la: "Unten", lb: "Außen", muskeln: ["schultern", "ruecken"],
    a: steh({ t: -40, th: 105, sh: 85, p: [44, 74], ua: 90, fa: 95, seil: [100, 108], m: (z) => griff(z.a) }),
    b: steh({ t: -40, th: 105, sh: 85, p: [44, 74], ua: 40, fa: 30, seil: [100, 108], m: (z) => griff(z.a) }),
  },
  "seitheben-kabel": {
    name: "Seitheben am Kabel", la: "Unten", lb: "Oben", muskeln: ["schultern"],
    a: steh({ ua: 95, fa: 90, seil: [64, 112], m: (z) => griff(z.a) }),
    b: steh({ ua: 15, fa: 10, seil: [64, 112], m: (z) => griff(z.a) }),
  },
  "frontheben-kabel": {
    name: "Frontheben am Kabel", la: "Unten", lb: "Oben", muskeln: ["schultern"],
    a: steh({ ua: 85, fa: 80, seil: [10, 112], m: (z) => griff(z.a) }),
    b: steh({ ua: -5, fa: -5, seil: [10, 112], m: (z) => griff(z.a) }),
  },
  "aufrechtes-rudern": {
    name: "Aufrechtes Rudern", la: "Unten", lb: "Oben", muskeln: ["schultern", "nacken"],
    a: steh({ ua: 95, fa: 80, seil: [72, 112], m: (z) => stange(z.a) }),
    b: steh({ ua: -50, fa: 125, seil: [72, 112], m: (z) => stange(z.a) }),
  },
  "pull-through": {
    name: "Pull-Through", la: "Vorgebeugt", lb: "Aufrecht", muskeln: ["gesaess", "beinbeuger", "ruecken"],
    a: steh({ t: -28, th: 105, sh: 85, p: [44, 74], ua: 105, fa: 100, seil: [6, 108], m: (z) => griff(z.a) }),
    b: steh({ t: -92, th: 90, sh: 90, ua: 80, fa: 85, seil: [6, 108], m: (z) => griff(z.a) }),
  },
};
