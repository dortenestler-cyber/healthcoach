"use client";

import type { Tone } from "@/components/charts/scale";

export type Blatt = { day: string; v: number | null };

// Kopf der Detailseiten: große Zahl mit Wort, darunter die letzten Tage als Säulen (Länge und Helligkeit sind der Wert, mehr ist heller).
// Der gewählte Tag ist voll hell, Tage ohne Wert sind Punkte. Zahl und Wort stehen immer da, die Farbe nie allein. Tippen auf eine Säule wählt den Tag.
export default function WertKopf({ tone, blaetter, gewaehlt, center, caption, label, onPick }: { tone: Tone; blaetter: Blatt[]; gewaehlt: string; value?: number; center: string; caption: string; label: string; onPick?: (day: string) => void }) {
  return (
    <div className={`wert-kopf cb-${tone}`} role="group" aria-label={label}>
      <b className="wert-kopf-zahl">{center}</b>
      <span className="wert-kopf-wort">{caption}</span>
      {blaetter.length > 0 && (
        <div className="wert-saeulen">
          {blaetter.map((b) => {
            const an = b.day === gewaehlt;
            const kurz = new Date(b.day + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
            const h = b.v === null ? 0 : 10 + Math.max(0, Math.min(1, b.v)) * 90;
            return (
              <button key={b.day} type="button" className="wert-saeule" data-an={an} disabled={!onPick} onClick={() => onPick?.(b.day)} aria-label={b.v === null ? `${kurz}, kein Wert` : kurz} aria-pressed={an}>
                {b.v === null ? <i className="wert-punkt" /> : <i className="wert-balken" style={{ height: `${h}%`, opacity: an ? 1 : 0.3 + b.v * 0.5 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
