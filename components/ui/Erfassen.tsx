import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";

// Zeilen-Baustein fürs Erfassen (Paket A). Übersicht = Zeilen, Erfassen = Blatt (EditSheet).
// ErfassenGruppe: Zwischenzeile (z. B. „Körper · 2 von 3“) und eine Karte mit Zeilen.
// ErfassenZeile: Symbol im getönten Feld, Titel, Zusammenfassung, rechts Zustand: erledigt (✓), leer (+), Wert oder weiter (›).
export type ZeilenTon = "erholung" | "zyklus" | "blutung" | "training" | "warnung" | "wasser" | "medikament" | "neutral";

export function ErfassenGruppe({ titel, zaehler, children }: { titel: string; zaehler?: string; children: ReactNode }) {
  return (
    <section className="erf-gruppe">
      <div className="erf-kopf"><span>{titel}</span>{zaehler && <span>{zaehler}</span>}</div>
      <div className="erf-karte">{children}</div>
    </section>
  );
}

type Rechts = "erledigt" | "leer" | "weiter" | "keins";

type ZeileProps = {
  icon: IconName;
  ton?: ZeilenTon;
  titel: string;
  text?: string;
  rechts?: Rechts;
  wert?: string; // statt Zustand: Wert rechts, z. B. „63,4 kg“
  wertText?: string; // kleine Zeile unter dem Wert
  leiste?: number; // 0 bis 100: dünner Balken unter dem Text (z. B. Wasser)
  gedimmt?: boolean;
  onClick?: () => void;
};

export function ErfassenZeile({ icon, ton = "neutral", titel, text, rechts = "weiter", wert, wertText, leiste, gedimmt, onClick }: ZeileProps) {
  const inhalt = (
    <>
      <span className={"erf-ico erf-ton-" + ton}><Icon name={icon} /></span>
      <span className="erf-text">
        <b>{titel}</b>
        {text && <span>{text}</span>}
        {leiste !== undefined && <span className="erf-leiste" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, leiste)) + "%" }} /></span>}
      </span>
      {wert ? (
        <span className="erf-wert">{wert}{wertText && <small>{wertText}</small>}</span>
      ) : rechts === "erledigt" ? (
        <span className="erf-ok" role="img" aria-label="erledigt"><Icon name="haken" size={18} /></span>
      ) : rechts === "keins" ? null : rechts === "leer" ? (
        <span className="erf-plus" role="img" aria-label="eintragen"><Icon name="plus" size={18} /></span>
      ) : (
        <span className="erf-weiter" aria-hidden="true"><Icon name="weiter" size={20} /></span>
      )}
    </>
  );
  return (
    <button type="button" className={"erf-zeile" + (gedimmt ? " erf-gedimmt" : "")} onClick={onClick}>
      {inhalt}
    </button>
  );
}
