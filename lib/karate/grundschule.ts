// Karate-Grundschule (Kihon): Techniken mit Figur in drei Phasen (Konzept docs/konzept-karate-grundschule.md).
// Posen sind Gelenkpunkte in einer Zeichenfläche 120 × 120, Seitenansicht nach rechts (Stände Kiba und Hangetsu von vorn).
// Phase 1 und 3 sind gesetzt, Phase 2 liegt dazwischen (Mittelwert), wenn nichts anderes angegeben ist.
// Neue Technik = ein Eintrag in TECHNIKEN. Die Posen sind eine erste Version und werden am Gerät geprüft.

export type P = [number, number];
export type Pose = { h: P; s: P; p: P; k: P; f: P; k2: P; f2: P; e?: P; a?: P; e2?: P; a2?: P };
export type Fokus = "arm" | "arm2" | "beine" | "bein2" | "rumpf";
export type TGruppe = "Stände" | "Stöße" | "Abwehr" | "Tritte" | "Bewegung";
export const T_GRUPPEN: TGruppe[] = ["Stände", "Stöße", "Abwehr", "Tritte", "Bewegung"];

export type Technik = {
  key: string; // gs.<name>, gemeinsame Stufe in karate_progress
  name: string;
  de: string;
  gruppe: TGruppe;
  abKyu: number; // ab welchem Grad Prüfungsstoff (5 = schon für den 5. Kyu)
  phasen: [Pose, Pose, Pose];
  labels: [string, string, string];
  merk: string[];
  fokus: Fokus[];
};

const lerp = (a: Pose, b: Pose, t = 0.5): Pose => {
  const m = (x?: P, y?: P): P | undefined => (x && y ? [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t] : x ?? y);
  const o: Partial<Pose> = {};
  for (const key of ["h", "s", "p", "k", "f", "k2", "f2", "e", "a", "e2", "a2"] as const) o[key] = m(a[key], b[key]);
  return o as Pose;
};
const shift = (p: Pose, dx: number): Pose => {
  const o: Partial<Pose> = {};
  for (const [key, v] of Object.entries(p)) (o as Record<string, P>)[key] = [v[0] + dx, v[1]];
  return o as Pose;
};
const spiegel = (p: Pose): Pose => {
  const o: Partial<Pose> = {};
  for (const [key, v] of Object.entries(p)) (o as Record<string, P>)[key] = [120 - v[0], v[1]];
  return o as Pose;
};

// Beine und Rumpf
type Beine = Pick<Pose, "h" | "s" | "p" | "k" | "f" | "k2" | "f2">;
const STAND: Beine = { h: [56, 24], s: [56, 38], p: [56, 70], k: [56, 92], f: [56, 112], k2: [56, 92], f2: [56, 112] };
const ZK: Beine = { h: [58, 24], s: [56, 38], p: [54, 72], k: [78, 84], f: [80, 112], k2: [38, 92], f2: [22, 112] };
const KOK: Beine = { h: [42, 24], s: [44, 38], p: [42, 74], k: [60, 90], f: [44, 112], k2: [66, 93], f2: [92, 112] };
const KIBA: Beine = { h: [60, 24], s: [60, 38], p: [60, 74], k: [34, 90], f: [32, 112], k2: [86, 90], f2: [88, 112] };
const HANGETSU: Beine = { h: [60, 24], s: [60, 38], p: [60, 72], k: [47, 92], f: [49, 112], k2: [73, 92], f2: [71, 112] };
const NEKO: Beine = { h: [44, 26], s: [44, 40], p: [44, 76], k: [62, 90], f: [44, 112], k2: [68, 98], f2: [84, 111] };
const SOCHIN: Beine = { h: [56, 32], s: [56, 46], p: [56, 80], k: [76, 92], f: [80, 112], k2: [36, 92], f2: [30, 112] };

// Arme: e/a = Ellbogen und Faust des nahen Arms, e2/a2 des fernen Arms
type Arme = Pick<Pose, "e" | "a" | "e2" | "a2">;
const HIK: Arme = { e: [46, 56], a: [52, 68], e2: [44, 58], a2: [50, 70] };
const KAMAE: Arme = { e: [70, 50], a: [80, 40], e2: [46, 56], a2: [52, 66] };
const FAUST_VORN: Arme = { e: [80, 40], a: [104, 40], e2: [44, 58], a2: [50, 70] };
const FAUST_HINTEN: Arme = { e: [48, 56], a: [52, 68], e2: [80, 40], a2: [104, 40] };

const pose = (b: Beine, a: Arme, extra: Partial<Pose> = {}): Pose => ({ ...b, ...a, ...extra });
const mit = (a: Pose, c: Pose, b?: Pose): [Pose, Pose, Pose] => [a, b ?? lerp(a, c), c];

const STANDS = (name: string, de: string, abKyu: number, ende: Pose, merk: string[], fokus: Fokus[] = ["beine"], mitte?: Pose): Technik => ({
  key: `gs.${name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "")}`,
  name, de, gruppe: "Stände", abKyu, phasen: mit(pose(STAND, HIK), ende, mitte), labels: ["Grundstellung", "Schritt", "Endstand"], merk, fokus,
});
const T = (name: string, de: string, gruppe: TGruppe, abKyu: number, a: Pose, c: Pose, labels: [string, string, string], merk: string[], fokus: Fokus[], b?: Pose): Technik => ({
  key: `gs.${name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "")}`,
  name, de, gruppe, abKyu, phasen: mit(a, c, b), labels, merk, fokus,
});

const ZK_KAMAE = pose(ZK, KAMAE);
const ZK_HINTEN = shift(ZK_KAMAE, -10);

export const TECHNIKEN: Technik[] = [
  // Stände
  STANDS("Zenkutsu-dachi", "Vorwärtsstand · vorderes Knie gebeugt", 5, pose(ZK, HIK), ["Vorderes Knie über dem Fuß, hinteres Bein gestreckt", "Hüfte zeigt nach vorn, Oberkörper aufrecht", "Beide Fußsohlen fest am Boden"]),
  STANDS("Kokutsu-dachi", "Rückwärtsstand · Gewicht hinten", 5, pose(KOK, HIK), ["Etwa siebzig Prozent des Gewichts auf dem hinteren Bein", "Hinteres Knie über dem Fuß, vorderes Bein fast gestreckt", "Oberkörper aufrecht, Hüfte leicht eingedreht"]),
  STANDS("Kiba-dachi", "Reiterstand · breit, Knie nach außen", 5, pose(KIBA, HIK), ["Füße parallel, Knie drücken nach außen", "Becken leicht aufgerichtet, Rücken gerade", "Gewicht mittig, tief genug für Spannung in den Oberschenkeln"]),
  STANDS("Hangetsu-dachi", "Halbmondstand · Knie nach innen (Sanchin-dachi)", 1, pose(HANGETSU, HIK), ["Fußspitzen leicht nach innen, Knie drücken zueinander", "Beine unter Spannung, Becken aufgerichtet", "Gewicht mittig"], ["beine", "rumpf"]),
  STANDS("Neko-ashi-dachi", "Katzenfußstand · fast das ganze Gewicht hinten", 2, pose(NEKO, HIK), ["Etwa neunzig Prozent des Gewichts auf dem hinteren Bein", "Vorderer Fuß berührt nur mit dem Ballen den Boden", "Hinteres Knie über dem Fuß"]),
  STANDS("Sochin-dachi", "Kraftstand · tief, Knie leicht nach innen", 2, pose(SOCHIN, HIK), ["Tief und breit, Gewicht mittig", "Hinteres Knie drückt nach innen", "Oberkörper aufrecht, Blick nach vorn"]),

  // Stöße und Schläge
  T("Oi-zuki", "Laufstoß · Stoß mit dem Arm der vorderen Seite", "Stöße", 5, ZK_HINTEN, pose(ZK, FAUST_VORN), ["Ausgangsstand", "Schritt, Hüfte nach vorn", "Kime"], ["Hüfte schiebt nach vorn, nicht nur der Arm", "Faust dreht erst kurz vor dem Ziel ein", "Gegenarm zieht gleichzeitig zur Hüfte (Hikite)"], ["arm", "beine"]),
  T("Gyaku-zuki", "Gegenstoß · Faust der hinteren Hand", "Stöße", 5, ZK_KAMAE, pose(ZK, FAUST_HINTEN, { s: [58, 38], h: [62, 24] }), ["Kamae", "Hüfte dreht", "Kime"], ["Hüfte dreht zuerst, die Faust folgt", "Gegenarm zieht gleichzeitig zur Hüfte (Hikite)", "Erst am Ende die Faust eindrehen und anspannen (Kime)"], ["arm2", "rumpf"]),
  T("Kizami-zuki", "Vorderarmstoß · schneller Stoß mit der vorderen Hand", "Stöße", 5, ZK_KAMAE, pose(shift(ZK, 6), FAUST_VORN), ["Kamae", "Gleitschritt", "Kime"], ["Kurz und schnell, Schulter bleibt unten", "Hinterer Fuß schiebt nach, Hüfte bleibt ruhig", "Sofort zurück in die Deckung"], ["arm"]),
  T("Shuto-uchi", "Handkantenschlag · von der Seite nach vorn", "Stöße", 4, pose(ZK, { e: [46, 56], a: [52, 68], e2: [60, 34], a2: [56, 26] }), pose(ZK, { e: [46, 56], a: [52, 68], e2: [78, 40], a2: [98, 46] }), ["Hand am Ohr", "Bogen nach vorn", "Treffer mit der Handkante"], ["Ellbogen führt, Hand folgt im Bogen", "Hand offen, Daumen angelegt", "Schulter bleibt locker"], ["arm2"]),
  T("Uraken-uchi", "Rückhandschlag · Faustrücken schnellt nach vorn", "Stöße", 4, pose(ZK, { e: [46, 56], a: [52, 68], e2: [66, 44], a2: [72, 34] }), pose(ZK, { e: [46, 56], a: [52, 68], e2: [80, 38], a2: [96, 34] }), ["Faust vor dem Gesicht", "Ellbogen bleibt unten", "Rücken der Faust trifft"], ["Schlag kommt aus dem Handgelenk und der Hüfte", "Ellbogen bleibt zunächst unten", "Sofort zurück"], ["arm2"]),
  T("Empi-uchi", "Ellbogenschlag · kurze Distanz", "Stöße", 5, pose(ZK, HIK), pose(ZK, { e: [46, 56], a: [52, 68], e2: [78, 48], a2: [66, 52] }), ["Faust an der Hüfte", "Ellbogen schwingt", "Ellbogen trifft"], ["Faust bleibt nah am Körper, Ellbogen nach vorn", "Hüfte schiebt mit", "Gegenarm zieht zurück"], ["arm2"]),

  // Abwehr
  T("Age-uke", "Aufwärtsblock · Abwehr nach oben", "Abwehr", 5, pose(ZK, { e: [56, 56], a: [58, 70], e2: [44, 58], a2: [50, 70] }), pose(ZK, { e: [74, 36], a: [70, 14], e2: [46, 56], a2: [52, 66] }), ["Faust an der Hüfte", "Arm kreuzt vor der Brust", "Unterarm über der Stirn"], ["Unterarm dreht beim Hochgehen ein", "Ellbogen bleibt beim Hochführen am Körper", "Faust endet etwa eine Faustlänge über der Stirn"], ["arm"]),
  T("Soto-ude-uke", "Abwehr von außen nach innen mit dem Unterarm", "Abwehr", 5, pose(ZK, { e: [44, 54], a: [56, 40], e2: [44, 58], a2: [50, 70] }), pose(ZK, { e: [72, 54], a: [76, 34], e2: [46, 56], a2: [52, 66] }), ["Arm hinten", "Bogen nach vorn", "Unterarm senkrecht"], ["Ellbogen bleibt eng am Körper", "Wirkt mit der Hüftdrehung", "Faust endet auf Schulterhöhe"], ["arm"]),
  T("Uchi-ude-uke", "Abwehr von innen nach außen mit dem Unterarm", "Abwehr", 4, pose(ZK, { e: [78, 48], a: [84, 38], e2: [44, 58], a2: [50, 70] }), pose(ZK, { e: [68, 52], a: [86, 46], e2: [46, 56], a2: [52, 66] }), ["Arm außen", "Bogen nach innen", "Unterarm vor dem Körper"], ["Ellbogen führt die Bewegung", "Faust endet auf Schulterhöhe vor der Brust", "Hüfte und Schulter arbeiten mit"], ["arm"]),
  T("Gedan-barai", "Abwehr nach unten · fegt nach außen", "Abwehr", 5, pose(ZK, { e: [56, 40], a: [70, 32], e2: [44, 58], a2: [50, 70] }), pose(ZK, { e: [70, 56], a: [92, 78], e2: [46, 56], a2: [52, 66] }), ["Faust an der Schulter", "Arm schwingt nach unten", "Unterarm über dem Knie"], ["Faust startet am gegenüberliegenden Ohr", "Unterarm bleibt vorn", "Endet etwa eine Faustlänge über dem Knie"], ["arm"]),
  T("Shuto-uke", "Handkantenabwehr · im Rückwärtsstand", "Abwehr", 5, pose(KOK, { e: [44, 50], a: [56, 42], e2: [34, 56], a2: [40, 68] }), pose(KOK, { e: [70, 50], a: [86, 38], e2: [58, 56], a2: [64, 60] }), ["Hand am Ohr", "Hand schwingt", "Handkante vor dem Körper"], ["Beide Hände arbeiten, die hintere Hand sichert vor dem Bauch", "Ellbogen vor dem Körper, Hand offen", "Hüfte dreht mit"], ["arm"]),
  T("Morote-uke", "Verstärkte Abwehr · zweite Hand stützt", "Abwehr", 5, pose(KOK, { e: [52, 54], a: [60, 62], e2: [48, 56], a2: [56, 66] }), pose(KOK, { e: [70, 52], a: [80, 38], e2: [58, 54], a2: [74, 52] }), ["Arme am Körper", "Arme schwingen", "Stützhand am Ellbogen"], ["Stützhand liegt am Ellbogen des Abwehrarms", "Kraft kommt aus der Hüfte", "Oberkörper bleibt aufrecht"], ["arm", "arm2"]),

  // Tritte
  T("Mae-geri", "Frontaltritt · gerade nach vorn", "Tritte", 5, pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }), pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { k2: [80, 76], f2: [108, 80] }), ["Standbein, Deckung", "Knie hoch (Kniehub)", "Fußballen trifft"], ["Knie zuerst hoch, dann schnellt der Unterschenkel", "Zehen anziehen, mit dem Fußballen treffen", "Sofort einziehen, Standbein bleibt fest"], ["bein2"], pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { k2: [78, 72], f2: [74, 94] })),
  T("Mawashi-geri", "Halbkreistritt · seitlich nach vorn", "Tritte", 5, pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }), pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { s: [52, 38], h: [50, 24], k2: [84, 68], f2: [106, 62] }), ["Standbein, Deckung", "Knie seitlich hoch", "Spann trifft"], ["Standfuß dreht ein, Hüfte öffnet sich", "Knie zeigt zuerst zum Ziel", "Spann oder Fußballen trifft, dann sofort zurück"], ["bein2", "rumpf"], pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { k2: [74, 70], f2: [60, 86] })),
  T("Yoko-geri", "Seitlicher Tritt · Keage schnellt, Kekomi stößt", "Tritte", 4, pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }), pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { s: [50, 38], h: [44, 26], k2: [76, 74], f2: [106, 70] }), ["Standbein, Deckung", "Knie angezogen", "Fußkante trifft"], ["Knie vor der Brust, Fuß flach angezogen", "Hüfte öffnet zur Seite, Blick zum Ziel", "Bein sofort einziehen"], ["bein2"], pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { k2: [72, 72], f2: [60, 88] })),
  T("Ushiro-geri", "Rückwärtstritt · gerade nach hinten", "Tritte", 5, pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }), pose(STAND, { e: [80, 50], a: [90, 52], e2: [76, 54], a2: [88, 58] }, { s: [66, 42], h: [74, 32], k2: [34, 76], f2: [8, 80] }), ["Standbein, Deckung", "Blick über die Schulter", "Ferse trifft nach hinten"], ["Zuerst über die Schulter zum Ziel sehen", "Oberkörper kippt nach vorn, Bein streckt nach hinten", "Ferse trifft, dann Bein einziehen"], ["bein2"], pose(STAND, { e: [76, 50], a: [84, 52], e2: [70, 54], a2: [80, 58] }, { s: [62, 40], h: [68, 28], k2: [44, 80], f2: [34, 96] })),
  T("Ura-mawashi-geri", "Halbkreistritt von innen · Fußsohle zieht in Bogen", "Tritte", 4, pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }), pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { s: [52, 38], h: [50, 24], k2: [84, 72], f2: [98, 58] }), ["Standbein, Deckung", "Bein streckt", "Sohle trifft im Bogen"], ["Bein schwingt gestreckt außen herum", "Ferse oder Sohle trifft", "Standbein dreht mit"], ["bein2"], pose(STAND, { e: [66, 52], a: [74, 44], e2: [46, 56], a2: [52, 66] }, { k2: [78, 74], f2: [88, 92] })),

  // Bewegung
  T("Hikite", "Zurückziehende Hand · Faust an der Hüfte", "Bewegung", 5, pose(ZK, FAUST_VORN), pose(ZK, FAUST_HINTEN), ["Faust vorn", "Hüfte dreht", "Faust an der Hüfte"], ["Handfläche nach oben, Ellbogen nach hinten", "Zieht gleichzeitig mit dem Stoß der anderen Hand", "Faust liegt locker an der Hüfte"], ["arm", "arm2"]),
  T("Kamae", "Kampfhaltung · bereit für Angriff und Abwehr", "Bewegung", 5, pose(STAND, HIK), ZK_KAMAE, ["Grundstellung", "Stand öffnen", "Kamae"], ["Aufrecht, Schultern locker", "Hände schützen Gesicht und Körper", "Gewicht mittig, bereit zum Schritt"], ["beine", "rumpf"]),
  T("Mawate", "Wendung · Drehung auf der Stelle", "Bewegung", 5, ZK_KAMAE, spiegel(ZK_KAMAE), ["Kamae", "Dreh über die Mitte", "Neue Richtung"], ["Gewicht über die Mitte, Hüfte führt", "Blick geht zuerst in die neue Richtung", "Stand bleibt auf gleicher Höhe, kein Hochschaukeln"], ["beine", "rumpf"], pose(STAND, KAMAE)),
  T("Yori-ashi", "Gleitschritt · kurzer Schritt ohne Standwechsel", "Bewegung", 5, shift(ZK_KAMAE, -8), shift(ZK_KAMAE, 4), ["Kamae", "Hinterer Fuß schiebt", "Neuer Stand"], ["Hinterer Fuß schiebt nach, der vordere gleitet", "Kopfhöhe bleibt gleich", "Gewicht fließt gleichmäßig nach vorn"], ["beine"]),
];

export const technik = (key: string) => TECHNIKEN.find((t) => t.key === key);
export const naechsterGrad = (t: Technik, ziel: number) => t.abKyu >= ziel; // relevant fürs Ziel (5 = Anfänger)

// Auswahl zum Üben: zuerst relevant fürs Ziel, dann „übe ich“ vor „offen“ vor „sitzt“, dann lange nicht dran, Gruppen gemischt
export type Zuletzt = Record<string, string>; // key → Tag
export function waehleGrundschule(ziel: number, stufe: (key: string) => "offen" | "uebe" | "sitzt", zuletzt: Zuletzt, verletzt: boolean, n = 4): Technik[] {
  const rang = (s: string) => (s === "uebe" ? 0 : s === "offen" ? 1 : 2);
  const frei = TECHNIKEN.filter((t) => !(verletzt && (t.gruppe === "Tritte" || ["gs.kiba-dachi", "gs.sochin-dachi", "gs.neko-ashi-dachi"].includes(t.key))));
  const sorted = frei
    .filter((t) => naechsterGrad(t, ziel))
    .sort((a, b) => rang(stufe(a.key)) - rang(stufe(b.key)) || (zuletzt[a.key] ?? "").localeCompare(zuletzt[b.key] ?? ""));
  const erst: Technik[] = [];
  const gr = new Set<string>();
  for (const t of sorted) if (!gr.has(t.gruppe)) (gr.add(t.gruppe), erst.push(t));
  return [...erst, ...sorted.filter((t) => !erst.includes(t))].slice(0, n);
}
