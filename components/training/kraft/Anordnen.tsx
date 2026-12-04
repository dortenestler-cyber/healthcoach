"use client";

import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { gruppenLabels, loese, verbinde, verschiebe, type MitGruppe } from "@/lib/kraft";

// Übungen anordnen und zu Supersätzen verbinden (Blatt). Für Vorlage und laufende Einheit.
// Karten untereinander, Übungen eines Supersatzes umrandet und durch eine Linie verbunden.
export default function Anordnen<T extends MitGruppe & { name: string }>({ open, titel, liste, onChange, onClose }: {
  open: boolean; titel: string; liste: T[]; onChange: (neu: T[]) => void; onClose: () => void;
}) {
  const labels = gruppenLabels(liste);
  return (
    <EditSheet title={titel} open={open} onClose={onClose} instant>
      <div className="kraft-reihe">
        {liste.map((u, i) => {
          const g = u.gruppe;
          const mitNachher = g !== null && liste[i + 1]?.gruppe === g;
          return (
            <div key={u.name} className="kraft-reihe-eintrag">
              <div className={g !== null ? "kraft-reihe-karte in-gruppe" : "kraft-reihe-karte"}>
                <div className="kraft-reihe-name">
                  {labels[i] && <span className="kraft-gruppe-tag"><Icon name="kette" size={14} />{labels[i]}</span>}
                  <b>{u.name}</b>
                </div>
                <div className="kraft-reihe-knoepfe">
                  <button type="button" className="icon-btn" aria-label={`${u.name} nach oben`} disabled={i === 0} onClick={() => onChange(verschiebe(liste, i, -1))}><Icon name="hoch" size={18} /></button>
                  <button type="button" className="icon-btn" aria-label={`${u.name} nach unten`} disabled={i === liste.length - 1} onClick={() => onChange(verschiebe(liste, i, 1))}><Icon name="runter" size={18} /></button>
                </div>
              </div>
              {i < liste.length - 1 && (
                <div className={mitNachher ? "kraft-reihe-kette an" : "kraft-reihe-kette"}>
                  <button type="button" className="pill pill-sm" aria-pressed={mitNachher} onClick={() => onChange(mitNachher ? loese(liste, i) : verbinde(liste, i))}>
                    <Icon name="kette" size={14} /> {mitNachher ? "Supersatz lösen" : "Als Supersatz verbinden"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </EditSheet>
  );
}
