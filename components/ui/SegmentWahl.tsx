"use client";

import { useId } from "react";

// Segmente statt Schieberegler (Paket A): fünf feste Stufen, ein Tipp, Ziffer in jedem Feld, Wort rechts neben dem Titel.
// Ohne Antwort (value null) ist kein Feld gewählt und das Wort ist „noch offen“. Ersetzt den früheren Schieberegler StufenRegler.
type Props = {
  label: string;
  levels: string[]; // Wörter je Stufe, 1 bis levels.length
  value: number | null;
  onChange: (v: number) => void;
  enden?: [string, string]; // Beschriftung links und rechts unter den Feldern
  kompakt?: boolean; // niedriger, für Zeilen mit drei Stufen
};

export default function SegmentWahl({ label, levels, value, onChange, enden, kompakt }: Props) {
  const id = useId();
  return (
    <div className="seg-block" role="radiogroup" aria-labelledby={id}>
      <div className="seg-kopf">
        <b id={id}>{label}</b>
        <span className={value === null ? "seg-wort seg-offen" : "seg-wort"} aria-live="polite">{value === null ? "noch offen" : levels[value - 1]}</span>
      </div>
      <div className={"seg" + (kompakt ? " seg-kompakt" : "")}>
        {levels.map((l, i) => (
          <button
            key={l + i}
            type="button"
            role="radio"
            aria-checked={value === i + 1}
            aria-label={l}
            className="seg-feld"
            onClick={() => onChange(i + 1)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {enden && <div className="seg-enden"><span>{enden[0]}</span><span>{enden[1]}</span></div>}
    </div>
  );
}
