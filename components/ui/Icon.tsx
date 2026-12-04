// Eine Icon-Familie (Paket A, docs/konzept-eintraege-schlanker.md): 24er Raster, Strich 1,75, runde Enden, Farbe vom Text.
// Gleiche Formen wie im Pitch (Blatt, Rosette) und passend zu SportIcon. Immer zusammen mit Wort oder aria-label.
const PATHS = {
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4",
  kettlebell: "M12 8.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 9.5a3 3 0 0 1 6 0",
  zyklus: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z",
  puls: "M3 12h4l2-6 4 12 2-6h6",
  plus: "M12 5v14M5 12h14",
  hoch: "M6 14l6-6 6 6",
  runter: "M6 10l6 6 6-6",
  kette: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  minus: "M5 12h14",
  haken: "M5 12.5l4.5 4.5L19 7.5",
  weiter: "M9 6l6 6-6 6",
  zurueck: "M15 6l-6 6 6 6",
  schliessen: "M6 6l12 12M18 6L6 18",
  tropfen: "M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z",
  mond: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z",
  tablette: "M10.5 20.5a4.2 4.2 0 0 1-6-6l9-9a4.2 4.2 0 0 1 6 6zM8.5 8.5l7 7",
  glas: "M7 4h10l-1.2 15a1.5 1.5 0 0 1-1.5 1.4H9.7A1.5 1.5 0 0 1 8.2 19zM7.4 9h9.2",
  flasche: "M10 3h4v3l2 3v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3zM8 13h8",
  tasse: "M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2M12 3.5v2",
  wein: "M8 3h8l-.5 6a3.5 3.5 0 0 1-7 0zM12 12.5V20M8.5 20h7",
  waage: "M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM9 10.5a3 3 0 0 1 6 0l-1 1h-4z",
  warnung: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 8v5M12 16.2v.01",
  blatt: "M5 19C5 10 10 5 20 5c0 10-5 14-13 14M5 19c3-4 6-7 10-9",
  ziel: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  welle: "M2 12c2.5-6 4.5 6 7 0s4.5 6 7 0c1.5-3 3-3 6 0",
  kalender: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 3.5V7M16 3.5V7",
  suche: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM20 20l-4.2-4.2",
  stern: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z",
  raster: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
