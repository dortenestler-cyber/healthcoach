import type { Sport } from "@/lib/training";

// Offener Sportarten-Katalog (Paket C): rund 60 Startsportarten in Gruppen, dazu eigene Namen.
// Jede Sportart gehört zu einem der fünf Bereiche der App (core). Alles, was nicht Karate, Kettlebell, Bouldern oder
// Ausdauer ist, läuft unter „Sonstiges“ mit eigenem Namen (sport_label), bis es eigene Seiten gibt.
export type KatalogSport = { key: string; label: string; gruppe: string; core: Sport };

const G = (gruppe: string, core: Sport, namen: string[]): KatalogSport[] =>
  namen.map((n) => ({ key: n.toLowerCase().replace(/[^a-zäöüß0-9]+/g, "-").replace(/^-|-$/g, ""), label: n, gruppe, core }));

export const KATALOG: KatalogSport[] = [
  { key: "kettlebell", label: "Kettlebell", gruppe: "Kraft", core: "kettlebell" },
  ...G("Kraft", "kettlebell", ["Krafttraining", "Hanteltraining", "Calisthenics", "Crossfit", "HIIT", "Functional Training", "Zirkeltraining"]),
  ...G("Ausdauer", "ausdauer", ["Laufen", "Trailrunning", "Radfahren", "Mountainbike", "Wandern", "Spazierengehen", "Nordic Walking", "Rudern", "Crosstrainer", "Inlineskaten"]),
  { key: "bouldern", label: "Bouldern", gruppe: "Klettern", core: "klettern" },
  ...G("Klettern", "klettern", ["Klettern", "Klettersteig"]),
  ...G("Mind & Body", "sonstiges", ["Yoga", "Pilates", "Tai-Chi", "Mobility", "Dehnen", "Faszientraining", "Rückentraining", "Barre", "Tanzen"]),
  ...G("Ball & Schläger", "sonstiges", ["Tennis", "Padel", "Badminton", "Tischtennis", "Squash", "Fußball", "Basketball", "Volleyball", "Handball", "Golf"]),
  ...G("Wasser", "sonstiges", ["Schwimmen", "Stand-up-Paddling", "Kajak", "Surfen", "Aquafit", "Segeln"]),
  ...G("Winter", "sonstiges", ["Skifahren", "Langlauf", "Snowboard", "Skitour", "Schneeschuhwandern", "Schlittschuhlaufen"]),
  { key: "karate", label: "Karate", gruppe: "Kampfsport", core: "karate" },
  ...G("Kampfsport", "karate", ["Judo", "Boxen", "Kickboxen", "Taekwondo", "Aikido", "Krav Maga", "Selbstverteidigung"]),
  ...G("Sonstiges", "sonstiges", ["Reiten", "Gartenarbeit", "Eigenes Training"]),
];

export const GRUPPEN = [...new Set(KATALOG.map((k) => k.gruppe))];
export const STANDARD_FAVORITEN = ["kettlebell", "bouldern", "karate", "laufen"];
export const sportByKey = (key: string) => KATALOG.find((k) => k.key === key);
