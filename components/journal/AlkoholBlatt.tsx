"use client";

import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";

// Zahl-Zeile Alkohol (Journal): große Zahl, −/+ und Schnellwahl 0 bis 4+. Jede Änderung speichert sofort.
export default function AlkoholBlatt({ open, onClose, wert, onChange }: { open: boolean; onClose: () => void; wert: number; onChange: (n: number) => void }) {
  const zahl = (n: number) => String(n).replace(".", ",");
  return (
    <EditSheet title="Alkohol" open={open} onClose={onClose} instant>
      <div className="jr-gross" aria-live="polite"><b>{zahl(wert)}</b><span>{wert === 1 ? "Getränk" : "Getränke"}</span></div>
      <div className="jr-schritt">
        <button type="button" className="jr-rund jr-rund-gross" aria-label="Weniger" disabled={wert <= 0} onClick={() => onChange(Math.max(0, wert - 1))}><Icon name="minus" /></button>
        <button type="button" className="jr-rund jr-rund-gross" aria-label="Mehr" onClick={() => onChange(wert + 1)}><Icon name="plus" /></button>
      </div>
      <div className="jr-schnell" role="group" aria-label="Schnellwahl">
        {[0, 1, 2, 3, 4].map((n) => (
          <button key={n} type="button" aria-pressed={n === 4 ? wert >= 4 : wert === n} onClick={() => onChange(n)}>{n === 4 ? "4+" : n}</button>
        ))}
      </div>
    </EditSheet>
  );
}
