"use client";

// Auswahl-Chips (Paket A): eine Familie für Sportart, Dauer, Symptome, Gewohnheiten.
// einzeln: genau einer gewählt (wie Radio). mehrfach: beliebig viele. Mindestens 44 px hoch.
export type Chip = { key: string; label: string; ton?: "warnung" };

type Props = {
  optionen: Chip[];
  gewaehlt: string[];
  onChange: (keys: string[]) => void;
  mehrfach?: boolean;
  label: string;
};

export default function ChipWahl({ optionen, gewaehlt, onChange, mehrfach, label }: Props) {
  const toggle = (k: string) => {
    if (!mehrfach) return onChange(gewaehlt[0] === k ? [] : [k]);
    onChange(gewaehlt.includes(k) ? gewaehlt.filter((x) => x !== k) : [...gewaehlt, k]);
  };
  return (
    <div className="chips" role={mehrfach ? "group" : "radiogroup"} aria-label={label}>
      {optionen.map((o) => {
        const an = gewaehlt.includes(o.key);
        return (
          <button
            key={o.key}
            type="button"
            role={mehrfach ? undefined : "radio"}
            aria-checked={mehrfach ? undefined : an}
            aria-pressed={mehrfach ? an : undefined}
            className={"chip-w" + (an ? " chip-w-an" : "") + (an && o.ton === "warnung" ? " chip-w-warn" : "")}
            onClick={() => toggle(o.key)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
