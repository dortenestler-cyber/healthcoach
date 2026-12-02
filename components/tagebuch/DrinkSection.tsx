"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useDrinks } from "@/lib/useDrinks";
import { ErfassenZeile } from "@/components/ui/Erfassen";
import EditSheet from "@/components/ui/EditSheet";
import Icon, { type IconName } from "@/components/ui/Icon";
import { useBlatt } from "@/lib/useBlatt";
import { amountText, DRINK_LABEL, fmtAmount, isLate, timeOf, type DrinkKind } from "@/lib/drinks";

// Getränke eines Tages (Paket C): eine Zeile mit Stand gegen das Ziel, Tipp öffnet das Blatt mit Kacheln.
// Ein Tipp auf eine Kachel trägt ein (Uhrzeit jetzt, an vergangenen Tagen 12:00 oder die gewählte), „Rückgängig“ gilt kurz.
const KACHELN: { kind: DrinkKind; amount: number; label: string; sub: string; icon: IconName }[] = [
  { kind: "wasser", amount: 0.25, label: "Glas", sub: "0,25 L", icon: "glas" },
  { kind: "wasser", amount: 0.5, label: "Flasche", sub: "0,5 L", icon: "flasche" },
  { kind: "wasser", amount: 1, label: "Groß", sub: "1 L", icon: "flasche" },
  { kind: "kaffee", amount: 1, label: "Kaffee", sub: "1 Tasse", icon: "tasse" },
  { kind: "tee", amount: 1, label: "Tee", sub: "1 Tasse", icon: "tasse" },
  { kind: "alkohol", amount: 1, label: "Alkohol", sub: "1 Glas", icon: "wein" },
];

export default function DrinkSection({ day }: { day: string }) {
  const d = useDrinks(day);
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("");
  const [zeit, setZeit] = useState(false);
  const [letzte, setLetzte] = useState<{ id: string; text: string } | null>(null);
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  useBlatt("getraenke", () => setOpen(true));
  useEffect(() => {
    if (!letzte) return;
    const t = setTimeout(() => setLetzte(null), 5000);
    return () => clearTimeout(t);
  }, [letzte]);
  useEffect(() => {
    if (!gewaehlt) return;
    const t = setTimeout(() => setGewaehlt(null), 600);
    return () => clearTimeout(t);
  }, [gewaehlt]);
  if (!supabase()) return null;
  const { rows, goal, error, fluid, pct } = d;
  const late = rows.some(isLate);

  const eintragen = async (k: (typeof KACHELN)[number]) => {
    setGewaehlt(k.label);
    const id = await d.add(k.kind, k.amount, time);
    if (id) setLetzte({ id, text: `${k.label} eingetragen` });
  };

  return (
    <>
      <ErfassenZeile icon="glas" ton="wasser" titel="Getränke" text={`Ziel ${fmtAmount(goal)} L`} wert={`${fmtAmount(fluid)} L`} leiste={pct} onClick={() => setOpen(true)} />
      <EditSheet title="Getränke" open={open} onClose={() => setOpen(false)} instant error={error}>
        <p className="blatt-label">{fmtAmount(fluid)} von {fmtAmount(goal)} L · davon Wasser {fmtAmount(d.totals.wasser)} L</p>
        <div className="kachel-raster">
          {KACHELN.map((k) => (
            <button key={k.label} type="button" className={"kachel" + (gewaehlt === k.label ? " kachel-an" : "")} onClick={() => eintragen(k)}>
              <Icon name={k.icon} size={26} />
              <b>{k.label}</b>
              <small>{k.sub}</small>
            </button>
          ))}
        </div>
        {letzte && (
          <div className="blatt-eintrag" role="status">
            <span>{letzte.text}</span>
            <button type="button" className="btn btn-link" onClick={() => { d.remove(letzte.id); setLetzte(null); }}>Rückgängig</button>
          </div>
        )}
        {zeit ? (
          <label className="field">
            <span className="meta">Uhrzeit</span>
            <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        ) : (
          <button type="button" className="btn btn-soft btn-44" onClick={() => setZeit(true)}>Uhrzeit ändern · {day === new Date().toLocaleDateString("sv-SE") ? "jetzt" : "12:00"}</button>
        )}
        {rows.length > 0 && (
          <>
            <p className="blatt-label">Eingetragen</p>
            <div className="blatt-liste">
              {rows.map((r) => (
                <div key={r.id} className="blatt-eintrag">
                  <span>
                    {timeOf(r.at)} · {DRINK_LABEL[r.kind]} {amountText(r.kind, Number(r.amount))}
                    {isLate(r) && <span className="drink-late"> · nach 14 Uhr</span>}
                  </span>
                  <button type="button" className="btn btn-link" aria-label={`${DRINK_LABEL[r.kind]} um ${timeOf(r.at)} entfernen`} onClick={() => d.remove(r.id)}>Entfernen</button>
                </div>
              ))}
            </div>
          </>
        )}
        {late && <span className="meta drink-late">Koffein nach 14 Uhr ist als Gewohnheit gesetzt.</span>}
      </EditSheet>
    </>
  );
}
