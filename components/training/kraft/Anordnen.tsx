"use client";

import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { useState } from "react";
import UebungsAuswahl from "@/components/training/kraft/UebungsAuswahl";
import type { Uebung as BibUebung } from "@/lib/uebungen";
import { gruppenLabels, loese, verbinde, verschiebe, type MitGruppe } from "@/lib/kraft";

// Übungen anordnen und zu Supersätzen verbinden (Blatt). Für Vorlage und laufende Einheit.
// Karten untereinander, Übungen eines Supersatzes umrandet und durch eine Linie verbunden.
// Optional: Übung entfernen (mit Rückfrage) und gegen eine andere aus der Bibliothek tauschen.
export default function Anordnen<T extends MitGruppe & { name: string }>({ open, titel, liste, onChange, onClose, onEntfernen, onTausche }: {
  open: boolean; titel: string; liste: T[]; onChange: (neu: T[]) => void; onClose: () => void;
  onEntfernen?: (i: number) => void; onTausche?: (i: number, wahl: BibUebung | string) => void;
}) {
  const labels = gruppenLabels(liste);
  const [frage, setFrage] = useState<number | null>(null);
  const [tausch, setTausch] = useState<number | null>(null);
  return (
    <>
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
              {(onTausche || onEntfernen) && (
                <div className="kraft-reihe-aktionen">
                  {frage === i ? (
                    <>
                      <span className="meta">{u.name} entfernen?</span>
                      <button type="button" className="btn btn-soft kraft-rot" onClick={() => { setFrage(null); onEntfernen?.(i); }}>Entfernen</button>
                      <button type="button" className="btn btn-link" onClick={() => setFrage(null)}>Abbrechen</button>
                    </>
                  ) : (
                    <>
                      {onTausche && <button type="button" className="btn btn-link" onClick={() => setTausch(i)}>Austauschen</button>}
                      {onEntfernen && <button type="button" className="btn btn-link" onClick={() => setFrage(i)}>Entfernen</button>}
                    </>
                  )}
                </div>
              )}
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
    {onTausche && (
      <UebungsAuswahl
        open={tausch !== null}
        vorhanden={liste.map((x) => x.name)}
        onWahl={(u) => { if (tausch !== null) onTausche(tausch, u); setTausch(null); }}
        onEigene={(n) => { if (tausch !== null) onTausche(tausch, n); setTausch(null); }}
        onClose={() => setTausch(null)}
      />
    )}
    </>
  );
}
