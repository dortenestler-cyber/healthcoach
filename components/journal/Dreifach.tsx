"use client";

import Icon, { type IconName } from "@/components/ui/Icon";

// Zeile mit Dreifach-Schalter (Journal): ✕ Nein · – nicht beantwortet · ✓ Ja. „Nein“ ist eine echte Antwort.
export default function Dreifach({ label, icon, ton, wert, hinweis, onChange }: {
  label: string; icon: IconName; ton: string; wert: boolean | undefined; hinweis?: string; onChange: (v: boolean | undefined) => void;
}) {
  return (
    <div className="jr-zeile" role="group" aria-label={label}>
      <span className={"erf-ico erf-ton-" + ton}><Icon name={icon} /></span>
      <span className="erf-text">
        <b>{label}</b>
        {hinweis && <span>{hinweis}</span>}
      </span>
      <div className="jr-schalter">
        <button type="button" className="jr-nein" aria-label="Nein" aria-pressed={wert === false} onClick={() => onChange(false)}><Icon name="schliessen" size={16} /></button>
        <button type="button" aria-label="Nicht beantwortet" aria-pressed={wert === undefined} onClick={() => onChange(undefined)}><Icon name="minus" size={16} /></button>
        <button type="button" className="jr-ja" aria-label="Ja" aria-pressed={wert === true} onClick={() => onChange(true)}><Icon name="haken" size={16} /></button>
      </div>
    </div>
  );
}
