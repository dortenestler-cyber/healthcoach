"use client";

import { useEffect, useRef } from "react";
import Icon from "@/components/ui/Icon";
import Rad from "@/components/ui/Rad";

// Schritt-Wähler (Paket A, z. B. Gewicht): große Zahl mit − und +. Halten wiederholt, nach 0,5 s schneller.
// Ziffern in gleicher Breite, damit die Zahl beim Zählen nicht springt.
type Props = { label: string; value: number; step: number; min: number; max: number; einheit: string; nachkomma?: number; onChange: (v: number) => void };

export default function Schrittwahl({ label, value, step, min, max, einheit, nachkomma = 1, onChange }: Props) {
  const wert = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { wert.current = value; }, [value]);
  const stopp = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => stopp, []);
  const runde = (v: number) => Math.round(v * 10 ** nachkomma) / 10 ** nachkomma;
  const los = (richtung: 1 | -1) => {
    let n = 0;
    const tick = () => {
      const neu = Math.min(max, Math.max(min, runde(wert.current + richtung * step)));
      if (neu !== wert.current) { wert.current = neu; onChange(neu); }
      n += 1;
      timer.current = setTimeout(tick, n < 3 ? 450 : 90);
    };
    tick();
  };
  const zahl = value.toFixed(nachkomma).replace(".", ",");
  return (
    <>
    <div className="schritt" role="group" aria-label={label}>
      <button type="button" className="schritt-knopf" aria-label={`${label} verringern`} onPointerDown={() => los(-1)} onPointerUp={stopp} onPointerLeave={stopp} onPointerCancel={stopp}>
        <Icon name="minus" size={28} />
      </button>
      <span className="schritt-zahl" aria-live="polite">{zahl} <small>{einheit}</small></span>
      <button type="button" className="schritt-knopf" aria-label={`${label} erhöhen`} onPointerDown={() => los(1)} onPointerUp={stopp} onPointerLeave={stopp} onPointerCancel={stopp}>
        <Icon name="plus" size={28} />
      </button>
    </div>
    {nachkomma === 1 && <Rad label={label} value={value} min={min} max={max} einheit={einheit} onChange={onChange} />}
    </>
  );
}
