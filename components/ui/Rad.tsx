"use client";

import { useEffect, useRef } from "react";

// Einstellrad (z. B. Gewicht): zwei Räder zum Wischen, ganze Zahl und Zehntel. Rastet ein, Ziffern in gleicher Breite.
type Props = { label: string; value: number; min: number; max: number; einheit: string; onChange: (v: number) => void };

const H = 44;

function Spalte({ label, anzahl, index, text, onIndex }: { label: string; anzahl: number; index: number; text: (i: number) => string; onIndex: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const aktiv = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !aktiv.current && Math.abs(el.scrollTop - index * H) > 1) el.scrollTop = index * H;
  }, [index]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    aktiv.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { aktiv.current = false; }, 150);
    const i = Math.min(anzahl - 1, Math.max(0, Math.round(el.scrollTop / H)));
    if (i !== index) onIndex(i);
  };
  return (
    <div className="rad-spalte" ref={ref} onScroll={onScroll} role="listbox" aria-label={label} tabIndex={0}
      onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); onIndex(Math.max(0, index - 1)); } if (e.key === "ArrowDown") { e.preventDefault(); onIndex(Math.min(anzahl - 1, index + 1)); } }}>
      {Array.from({ length: anzahl }, (_, i) => (
        <div key={i} role="option" aria-selected={i === index} className={"rad-zeile" + (i === index ? " rad-an" : "")}>{text(i)}</div>
      ))}
    </div>
  );
}

export default function Rad({ label, value, min, max, einheit, onChange }: Props) {
  const gesamt = Math.min(max * 10, Math.max(min * 10, Math.round(value * 10)));
  const ganz = Math.floor(gesamt / 10);
  const zehntel = gesamt % 10;
  const setze = (g: number, z: number) => onChange(Math.min(max * 10, Math.max(min * 10, g * 10 + z)) / 10);
  const anzahlGanz = Math.floor(max) - Math.ceil(min) + 1;
  const ersteGanz = Math.ceil(min);
  return (
    <div className="rad" role="group" aria-label={`${label} einstellen`}>
      <div className="rad-band" aria-hidden="true" />
      <Spalte label={`${label}, ganze ${einheit}`} anzahl={anzahlGanz} index={ganz - ersteGanz} text={(i) => String(i + ersteGanz)} onIndex={(i) => setze(i + ersteGanz, zehntel)} />
      <span className="rad-komma" aria-hidden="true">,</span>
      <Spalte label={`${label}, Zehntel`} anzahl={10} index={zehntel} text={(i) => String(i)} onIndex={(i) => setze(ganz, i)} />
      <span className="rad-einheit" aria-hidden="true">{einheit}</span>
    </div>
  );
}
