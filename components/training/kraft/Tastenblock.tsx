"use client";

import { useEffect, useState } from "react";

export type Feld = "kg" | "reps" | "rpe";
const NAME: Record<Feld, string> = { kg: "Gewicht in kg", reps: "Wiederholungen", rpe: "Anstrengung 1–10" };

// Tastenblock in der Daumenzone (statt iOS-Tastatur): Ziffern, Komma, Rück, Sprung zum nächsten Feld.
// Die erste Ziffer ersetzt den Wert, danach wird angehängt. Jede Eingabe gilt sofort.
export default function Tastenblock({
  feld, wert, schritt, vorher, onChange, onFeld, onFertig,
}: {
  feld: Feld;
  wert: number;
  schritt: number; // ±-Schritt für Gewicht
  vorher: number | null; // Wert des Satzes davor
  onChange: (v: number) => void;
  onFeld: (f: Feld) => void;
  onFertig: () => void;
}) {
  const [puffer, setPuffer] = useState<string | null>(null); // null = noch nichts getippt
  useEffect(() => setPuffer(null), [feld]);

  const setze = (txt: string) => {
    setPuffer(txt);
    const n = parseFloat(txt.replace(",", "."));
    onChange(Number.isFinite(n) ? n : 0);
  };
  const taste = (t: string) => {
    const basis = puffer ?? "";
    if (t === "," && (feld !== "kg" || basis.includes(","))) return;
    const next = basis + t;
    if (next.replace(",", "").length > 4) return;
    setze(feld === "rpe" && parseFloat(next) > 10 ? t : next);
  };
  const zurueck = () => setze((puffer ?? String(wert)).slice(0, -1));
  const anzeige = puffer ?? String(wert).replace(".", ",");
  const reihe: Feld[] = ["kg", "reps", "rpe"];

  return (
    <div className="kraft-pad" role="group" aria-label="Tastenblock">
      <div className="card-row">
        <div>
          <span className="eyebrow">{NAME[feld]}</span>
          <div className="kraft-pad-wert">{anzeige}</div>
        </div>
        <div className="chips">
          {feld === "kg" && (
            <>
              <button type="button" className="pill pill-sm" onClick={() => setze(String(Math.max(0, wert - schritt)).replace(".", ","))}>− {String(schritt).replace(".", ",")}</button>
              <button type="button" className="pill pill-sm" onClick={() => setze(String(wert + schritt).replace(".", ","))}>+ {String(schritt).replace(".", ",")}</button>
            </>
          )}
          {vorher !== null && (
            <button type="button" className="pill pill-sm" onClick={() => setze(String(vorher).replace(".", ","))}>wie davor</button>
          )}
        </div>
      </div>
      <div className="kraft-keys">
        {["1", "2", "3"].map((t) => <button key={t} type="button" onClick={() => taste(t)}>{t}</button>)}
        <button type="button" className="kraft-key-s" aria-label="Löschen" onClick={zurueck}>⌫</button>
        {["4", "5", "6"].map((t) => <button key={t} type="button" onClick={() => taste(t)}>{t}</button>)}
        <button type="button" className="kraft-key-s" onClick={() => taste(",")} disabled={feld !== "kg"}>,</button>
        {["7", "8", "9"].map((t) => <button key={t} type="button" onClick={() => taste(t)}>{t}</button>)}
        <button type="button" className="kraft-key-s" onClick={() => onFeld(reihe[(reihe.indexOf(feld) + 1) % 3])}>
          {feld === "kg" ? "Wdh." : feld === "reps" ? "Anstr." : "kg"}
        </button>
        <button type="button" className="kraft-key-s" aria-label="Voriges Feld" onClick={() => onFeld(reihe[(reihe.indexOf(feld) + 2) % 3])}>‹</button>
        <button type="button" onClick={() => taste("0")}>0</button>
        <button type="button" className="kraft-key-s" aria-label="Nächstes Feld" onClick={() => onFeld(reihe[(reihe.indexOf(feld) + 1) % 3])}>›</button>
        <button type="button" className="kraft-key-ok" onClick={onFertig}>OK</button>
      </div>
    </div>
  );
}
