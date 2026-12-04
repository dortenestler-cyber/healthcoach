// Startauswahl der Übungsbibliothek: je 50 Übungen für Körpergewicht, Kurzhantel, Langhantel und Kettlebell sowie Maschinen und Kabelzug
// (Liste von Dodo geprüft, 4. Dez; dazu Maschinen und Kabelzug). Eigene Übungen und Änderungen (Favorit, ausgeblendet, Notiz) stehen in der Tabelle `exercises`.
import { freiBild } from "@/lib/freiFiguren";
// Neue Startübungen hier eintragen: Name | Muskelkürzel | optional Bild (Figur in UebungsBild.tsx).

export type Geraet = "koerper" | "kurzhantel" | "langhantel" | "kettlebell" | "maschine" | "kabel";
export const GERAETE: { key: Geraet; label: string }[] = [
  { key: "koerper", label: "Körpergewicht" },
  { key: "kurzhantel", label: "Kurzhantel" },
  { key: "langhantel", label: "Langhantel" },
  { key: "kettlebell", label: "Kettlebell" },
  { key: "maschine", label: "Maschine" },
  { key: "kabel", label: "Kabel" },
];
export const GERAET_LABEL: Record<string, string> = { koerper: "Körpergewicht", kurzhantel: "Kurzhantel", langhantel: "Langhantel", kettlebell: "Kettlebell", maschine: "Maschine", kabel: "Kabel", sonstiges: "Sonstiges" };

// Muskelgruppen (Schlüssel → Anzeige)
export const MUSKELN: Record<string, string> = {
  brust: "Brust", schultern: "Schultern", trizeps: "Trizeps", bizeps: "Bizeps", ruecken: "Rücken", nacken: "Nacken",
  rumpf: "Rumpf", gesaess: "Gesäß", quads: "Oberschenkel vorn", beinbeuger: "Oberschenkel hinten", waden: "Waden",
  unterarme: "Unterarme", ganz: "Ganzkörper",
};
const KUERZEL: Record<string, string> = { B: "brust", S: "schultern", T: "trizeps", I: "bizeps", R: "ruecken", N: "nacken", K: "rumpf", G: "gesaess", Q: "quads", H: "beinbeuger", W: "waden", U: "unterarme", A: "ganz" };
export const BILD_KUERZEL: Record<string, string> = { gq: "goblet-squat", sw: "kettlebell-swing", lp: "liegestuetz", cp: "clean-press", rd: "rumaenisches-kreuzheben", au: "ausfallschritt", tu: "tuerkischer-aufstieg" };

export type KatalogUebung = { key: string; name: string; geraet: Geraet | "sonstiges"; muskeln: string[]; bild: string | null; karate: string | null };

// Karate-Kraftübungen (Filter „Karate“): Gruppe → Zeilen `Gerät|Name|Muskeln|optional Bild`.
// Gibt es Gerät und Name schon in der Startauswahl, wird sie nur mit der Gruppe verknüpft, sonst neu angelegt.
export const KARATE_GRUPPEN = ["Schlagkraft", "Schulter, Arm, Faust", "Hüfte und Beine", "Rumpf"];
const KARATE: Record<string, string> = {
  "Schlagkraft": `sonstiges|Medizinball-Rotationswurf an die Wand|KSG
kettlebell|Swing beidhändig|GHR
kurzhantel|Russian Twist|K
kettlebell|Woodchopper|KSG
kurzhantel|Woodchopper|K
sonstiges|Woodchopper am Kabel|KSG
langhantel|Landmine Rotation|KSG
koerper|Explosive Liegestütze mit Abdruck|BTS
kurzhantel|Push Press|SQT`,
  "Schulter, Arm, Faust": `kurzhantel|Einarmiges Drücken im Stand mit Gegenrotation|STK
sonstiges|Gummiband-Schlag gegen Widerstand|SBT
kettlebell|Bottoms-up Press|SKU
koerper|Dips am Stuhl|TBS
kurzhantel|Handgelenk-Curl|U
sonstiges|Unterarmcurls mit Hantel|U
koerper|Faust-Liegestütze auf den Knöcheln|BTU`,
  "Hüfte und Beine": `koerper|Cossack Squat|QGH
koerper|Seitlicher Ausfallschritt|QGH
koerper|Hüftbeuger-Heben im Stand|KQ
kurzhantel|Rumänisches Kreuzheben|HGR
koerper|Sprung-Ausfallschritt|QGW
kurzhantel|Kiba-Dachi-Halten mit Gewicht|QG`,
  "Rumpf": `sonstiges|Pallof Press|K
koerper|Seitstütz mit Beinheben|KG
koerper|Hollow Hold|K
koerper|Dead Bug|K
kettlebell|Türkischer Aufstieg|KSG|tu`,
};

const slug = (s: string) => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const LISTEN: Record<Geraet, string> = {
  koerper: `Liegestütz|BTSK|lp
Knieliegestütz|BTS
Diamant-Liegestütz|TBS
Breite Liegestütze|BST
Pike-Liegestütz|STB
Füße erhöhte Liegestütze|BST
Dips am Stuhl|TBS
Dips am Barren|TBS
Klimmzug|RIU
Klimmzug im Untergriff|IRU
Rudern unter dem Tisch|RIK
Kniebeuge|QGH
Sumo-Kniebeuge|QGH
Sprungkniebeuge|QGW
Pistol Squat (mit Hilfe)|QGK
Wandsitz|Q
Ausfallschritt|QGH|au
Rückwärts-Ausfallschritt|QG
Seitlicher Ausfallschritt|QGH
Walking Lunges|QGH
Bulgarian Split Squat|QG
Step-up|QG
Glute Bridge|GH
Einbeinige Glute Bridge|GH
Hip Thrust (Schulter erhöht)|GH
Wadenheben|W
Einbeiniges Wadenheben|W
Superman|RG
Bird Dog|KRG
Plank|K
Seitstütz|K
Plank mit Schulter-Tap|KS
Hollow Hold|K
Crunch|K
Bicycle Crunch|K
Russian Twist|K
Beinheben liegend|K
Beinheben hängend|KU
Bergsteiger|KQ
Dead Bug|K
Burpee|A
Hampelmann|A
Skater|QG
Inchworm|KSH
Bärengang|A
Good Morning|HGR
Reverse Snow Angel|RS
Cossack Squat|QGH
Box Jump|QGW
Handstand an der Wand halten|STK`,
  kurzhantel: `Goblet Squat|QG|gq
Kniebeuge mit Hanteln|QG
Ausfallschritt|QGH|au
Rückwärts-Ausfallschritt|QG
Walking Lunges|QGH
Bulgarian Split Squat|QG
Step-up|QG
Sumo-Kniebeuge|QGH
Rumänisches Kreuzheben|HGR|rd
Einbeiniges Rumänisches Kreuzheben|HGK
Kreuzheben|HGR
Hip Thrust|GH
Glute Bridge mit Hantel|GH
Wadenheben|W
Bankdrücken|BTS
Schrägbankdrücken|BST
Negativ-Schrägbankdrücken|BT
Fliegende|B
Schrägbank-Fliegende|BS
Bankdrücken im Neutralgriff|BT
Pullover|BR
Renegade Row|RKI
Schulterdrücken sitzend|ST
Schulterdrücken stehend|STK
Arnold Press|S
Seitheben|S
Vorgebeugtes Seitheben|SR
Frontheben|S
Aufrechtes Rudern|SN
Shrugs|N
Y-Raise|SR
Einarmiges Rudern|RI
Vorgebeugtes Rudern|RI
Brustgestütztes Rudern|RI
Bizeps-Curl|I
Hammer-Curl|IU
Konzentrations-Curl|I
Schrägbank-Curl|I
Zottman Curl|IU
Trizepsdrücken über Kopf|T
Trizeps Kickback|T
Skull Crusher|T
Trizeps-Dips mit Gewicht|T
Farmer's Walk|UNK
Suitcase Carry|KU
Thruster|A
Man Maker|A
Russian Twist|K
Woodchopper|K
Handgelenk-Curl|U`,
  langhantel: `Kniebeuge|QGH
Frontkniebeuge|QGK
Overhead Squat|QGS
Zercher Squat|QGK
Box Squat|QG
Pause Squat|QG
Ausfallschritt|QGH
Rückwärts-Ausfallschritt|QG
Split Squat|QG
Bulgarian Split Squat|QG
Step-up|QG
Kreuzheben|HGR
Sumo-Kreuzheben|GHQ
Rumänisches Kreuzheben|HGR|rd
Steifbeiniges Kreuzheben|HR
Defizit-Kreuzheben|HGR
Hip Thrust|GH
Glute Bridge|GH
Good Morning|HGR
Wadenheben stehend|W
Bankdrücken|BTS
Schrägbankdrücken|BST
Negativ-Bankdrücken|BT
Enges Bankdrücken|TB
Floor Press|TB
Schulterdrücken stehend|STK
Schulterdrücken sitzend|ST
Push Press|SQT
Nackendrücken|ST
Frontheben|S
Aufrechtes Rudern|SN
Shrugs|N
Vorgebeugtes Rudern|RI
Pendlay Row|RI
Yates Row|RI
T-Bar Row|RI
Rack Pull|RN
Bizeps-Curl|I
Reverse Curl|IU
Preacher Curl|I
Skull Crusher|T
Französisches Trizepsdrücken|T
JM Press|T
Power Clean|AG
Hang Clean|AN
Clean & Press|A|cp
Snatch|A
Thruster|A
Landmine Press|SK
Ab-Rollout|K`,
  kettlebell: `Swing beidhändig|GHR|sw
Swing einarmig|GHK|sw
American Swing|GHS|sw
Goblet Squat|QG|gq
Front Squat|QGK|gq
Double Front Squat|QGK
Overhead Squat|QGS
Sumo-Kniebeuge|QGH
Clean|GHS
Double Clean|GHS
Clean & Press|SGT|cp
Clean & Jerk|A
Snatch|A
Half Snatch|GS
Press|ST|cp
Push Press|STQ
Bottoms-up Press|SKU
Sitzendes Drücken|ST
Thruster|A
Türkischer Aufstieg|KSG|tu
Halber Türkischer Aufstieg|KS
Windmill|KSH
Bent Press|KS
Rumänisches Kreuzheben|HGR|rd
Einbeiniges Rumänisches Kreuzheben|HGK
Sumo Deadlift|GHQ
Kreuzheben|HGR
Ausfallschritt|QGH|au
Rückwärts-Ausfallschritt|QG
Seitlicher Ausfallschritt|QGH
Cossack Squat|QGH
Step-up|QG
Bulgarian Split Squat|QG
Rudern einarmig|RI
Renegade Row|RKI
Gorilla Row|RI
Halo|SK
Around the World|KS
Figure 8|KU
Slingshot|K
Hip Bridge|GH
Hip Thrust|GH
Farmer's Walk|UNK
Suitcase Carry|KU
Rack Carry|KSN
Overhead Carry|SK
Russian Twist|K
Woodchopper|K
Pullover|BR
Trizepsstrecken über Kopf|T`,
  maschine: `Brustpresse|BTS
Schrägbank-Brustpresse|BST
Butterfly|BS
Reverse Butterfly|SRN
Schulterpresse|ST
Seitheben an der Maschine|S
Latzug|RI
Latzug enger Griff|RI
Rudern sitzend|RI
Rudern brustgestützt|RI
Assistierter Klimmzug|RI
Pullover-Maschine|RB
Rückenstrecker|RGH
Bizeps-Curl|I
Trizepspresse|T
Dip-Maschine|TBS
Beinpresse|QGH
Beinstrecker|Q
Beinbeuger sitzend|H
Beinbeuger liegend|H
Adduktoren|QG
Abduktoren|G
Wadenheben sitzend|W
Wadenpresse an der Beinpresse|W
Hip Thrust|GH
Glute Kickback|G
Hackenschmidt-Kniebeuge|QG
Kniebeuge an der Smith-Maschine|QGH
Bankdrücken an der Smith-Maschine|BTS
Schulterdrücken an der Smith-Maschine|ST
Rudern an der Smith-Maschine|RI
Bauchpresse|K
Rumpfrotation|K`,
  kabel: `Cable Crossover|BS
Kabel-Fly von unten|BS
Kabel-Brustpressen|BT
Latzug|RI
Rudern sitzend|RI
Rudern einarmig|RI
Straight-Arm Pulldown|R
Face Pull|SNR
Reverse Fly am Kabel|SR
Seitheben am Kabel|S
Frontheben am Kabel|S
Aufrechtes Rudern|SN
Bizeps-Curl|I
Hammer-Curl am Seil|IU
Trizepsdrücken am Seil|T
Trizepsdrücken an der Stange|T
Trizepsstrecken über Kopf|T
Trizeps Kickback|T
Glute Kickback|G
Hüftabduktion am Kabel|G
Pull-Through|GHR
Kabel-Crunch|K`,
};

// Figuren der Maschinen- und Kabelübungen (lib/maschinenFiguren.ts): Name → Figur. Gleiche Namen bei beiden Geräten teilen sich eine Figur, wo die Bewegung gleich ist.
const MASCHINEN_BILD: Record<string, string> = {
  "maschine|Brustpresse": "brustpresse", "maschine|Schrägbank-Brustpresse": "schraegpresse", "maschine|Butterfly": "butterfly", "maschine|Reverse Butterfly": "reverse-butterfly",
  "maschine|Schulterpresse": "schulterpresse", "maschine|Seitheben an der Maschine": "seitheben-maschine", "maschine|Latzug": "latzug", "maschine|Latzug enger Griff": "latzug",
  "maschine|Rudern sitzend": "rudern-maschine", "maschine|Rudern brustgestützt": "rudern-brust", "maschine|Assistierter Klimmzug": "assist-klimmzug", "maschine|Pullover-Maschine": "pullover",
  "maschine|Rückenstrecker": "rueckenstrecker", "maschine|Bizeps-Curl": "curl-maschine", "maschine|Trizepspresse": "trizeps-maschine", "maschine|Dip-Maschine": "dip-maschine",
  "maschine|Beinpresse": "beinpresse", "maschine|Beinstrecker": "beinstrecker", "maschine|Beinbeuger sitzend": "beinbeuger-sitzend", "maschine|Beinbeuger liegend": "beinbeuger-liegend",
  "maschine|Adduktoren": "adduktoren", "maschine|Abduktoren": "abduktoren", "maschine|Wadenheben sitzend": "waden-sitzend", "maschine|Wadenpresse an der Beinpresse": "wadenpresse",
  "maschine|Hip Thrust": "hip-thrust-maschine", "maschine|Glute Kickback": "gesaess-kickback", "maschine|Hackenschmidt-Kniebeuge": "hackenschmidt",
  "maschine|Kniebeuge an der Smith-Maschine": "smith-kniebeuge", "maschine|Bankdrücken an der Smith-Maschine": "smith-bankdruecken", "maschine|Schulterdrücken an der Smith-Maschine": "smith-schulterdruecken",
  "maschine|Rudern an der Smith-Maschine": "smith-rudern", "maschine|Bauchpresse": "bauchpresse", "maschine|Rumpfrotation": "rumpfrotation",
  "kabel|Cable Crossover": "crossover", "kabel|Kabel-Fly von unten": "kabel-fly-unten", "kabel|Kabel-Brustpressen": "kabel-brustpressen", "kabel|Latzug": "latzug",
  "kabel|Rudern sitzend": "kabel-rudern", "kabel|Rudern einarmig": "kabel-rudern", "kabel|Straight-Arm Pulldown": "gerader-arm-zug", "kabel|Face Pull": "face-pull",
  "kabel|Reverse Fly am Kabel": "reverse-fly-kabel", "kabel|Seitheben am Kabel": "seitheben-kabel", "kabel|Frontheben am Kabel": "frontheben-kabel", "kabel|Aufrechtes Rudern": "aufrechtes-rudern",
  "kabel|Bizeps-Curl": "curl-kabel", "kabel|Hammer-Curl am Seil": "curl-kabel", "kabel|Trizepsdrücken am Seil": "trizeps-druecken", "kabel|Trizepsdrücken an der Stange": "trizeps-druecken",
  "kabel|Trizepsstrecken über Kopf": "trizeps-ueberkopf", "kabel|Trizeps Kickback": "trizeps-kickback", "kabel|Glute Kickback": "gesaess-kickback-kabel", "kabel|Hüftabduktion am Kabel": "huefte-abduktion-kabel",
  "kabel|Pull-Through": "pull-through", "kabel|Kabel-Crunch": "kabel-crunch",
};

const START: KatalogUebung[] = (Object.keys(LISTEN) as Geraet[]).flatMap((g) =>
  LISTEN[g].split("\n").map((zeile) => {
    const [name, m, b] = zeile.split("|");
    return { key: `${g}-${slug(name)}`, name, geraet: g, muskeln: m.split("").map((c) => KUERZEL[c]), bild: b ? BILD_KUERZEL[b] : MASCHINEN_BILD[`${g}|${name}`] ?? freiBild(g, name), karate: null };
  }),
);

export const KATALOG: KatalogUebung[] = (() => {
  const liste = [...START];
  for (const [gruppe, zeilen] of Object.entries(KARATE)) {
    for (const zeile of zeilen.split("\n")) {
      const [g, name, m, b] = zeile.split("|");
      const key = `${g}-${slug(name)}`;
      const vorhanden = liste.find((u) => u.key === key);
      if (vorhanden) vorhanden.karate = gruppe;
      else liste.push({ key, name, geraet: g as Geraet | "sonstiges", muskeln: m.split("").map((c) => KUERZEL[c]), bild: b ? BILD_KUERZEL[b] : freiBild(g, name), karate: gruppe });
    }
  }
  return liste;
})();
