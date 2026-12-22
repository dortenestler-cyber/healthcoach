"use client";

import { useRef } from "react";
import Icon from "@/components/ui/Icon";

const TAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const shift = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

// Wochenleiste Mo bis So (Journal): Kreis je Tag. Sage mit Haken = alles beantwortet, Amber mit Haken = teilweise, leer = offen.
// Tipp wechselt den Tag, Wischen die Woche.
export default function Wochenleiste({ day, today, stand, onPick }: { day: string; today: string; stand: (d: string) => "voll" | "teils" | "leer"; onPick: (d: string) => void }) {
  const wd = (new Date(day + "T12:00:00").getDay() + 6) % 7;
  const montag = shift(day, -wd);
  const start = useRef<number | null>(null);
  const woche = (n: number) => {
    const ziel = shift(day, 7 * n);
    onPick(ziel > today ? today : ziel);
  };
  return (
    <div
      className="jr-woche"
      role="group"
      aria-label="Woche"
      onTouchStart={(e) => { start.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (start.current === null) return;
        const dx = e.changedTouches[0].clientX - start.current;
        start.current = null;
        if (Math.abs(dx) > 60) woche(dx < 0 ? 1 : -1);
      }}
    >
      {TAGE.map((t, i) => {
        const d = shift(montag, i);
        const zukunft = d > today;
        const s = zukunft ? "leer" : stand(d);
        const num = Number(d.slice(8));
        return (
          <button key={d} type="button" className="jr-tag" aria-current={d === day ? "date" : undefined} disabled={zukunft} onClick={() => onPick(d)} aria-label={`${t} ${num}${s === "voll" ? ", vollständig" : s === "teils" ? ", teilweise" : ""}`}>
            <span>{t}</span>
            <b>{num}</b>
            <i className={"jr-kreis jr-" + s + (d === today && s !== "leer" ? " jr-heute" : "")}>{s !== "leer" && <Icon name="haken" size={14} />}</i>
          </button>
        );
      })}
    </div>
  );
}
