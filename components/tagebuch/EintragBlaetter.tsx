"use client";

import { useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl, { type Chip } from "@/components/ui/ChipWahl";
import SegmentWahl from "@/components/ui/SegmentWahl";
import { BLEEDING } from "@/lib/catalog";
import { SAUNA_GAENGE, SAUNA_WANN, WANN_LABEL, type HabitDetails, type SaunaDetails } from "@/lib/habits";

// Blätter fürs Tagebuch (Paket B): je Eintragsart ein Blatt mit genau einer Aufgabe. Jede Änderung speichert sofort
// über das Tagebuch (Zustand dort, Speichern nach kurzer Pause).
const STUFEN = ["leicht", "mittel", "stark"];

export function BlutungBlatt({ open, onClose, value, onChange, eisprung }: { open: boolean; onClose: () => void; value: number; onChange: (v: number) => void; eisprung?: { optionen: Chip[]; gewaehlt: string[]; onChange: (k: string[]) => void; hinweis: string } }) {
  return (
    <EditSheet title="Blutung" open={open} onClose={onClose} instant>
      <SegmentWahl label="Stärke" levels={BLEEDING} value={value + 1} onChange={(v) => onChange(v - 1)} enden={["keine", "stark"]} />
      {eisprung && (
        <>
          <p className="blatt-label">{eisprung.hinweis}</p>
          <ChipWahl label="Eisprung-Zeichen" mehrfach optionen={eisprung.optionen} gewaehlt={eisprung.gewaehlt} onChange={eisprung.onChange} />
        </>
      )}
    </EditSheet>
  );
}

type Eintrag = { key: string; label: string };

// Symptome und Anzeichen: erst auswählen, dann die Stärke je Eintrag.
export function StaerkeBlatt({ titel, open, onClose, jetzt, jetztLabel, haeufig, weitere, werte, onChange }: {
  titel: string; open: boolean; onClose: () => void;
  jetzt?: Eintrag[]; jetztLabel?: string; haeufig: Eintrag[]; weitere: Eintrag[];
  werte: Record<string, number>; onChange: (key: string, v: number) => void;
}) {
  const [mehr, setMehr] = useState(false);
  const alle = [...(jetzt ?? []), ...haeufig, ...weitere];
  const gewaehlt = alle.filter((e) => (werte[e.key] ?? 0) > 0);
  const chips = (l: Eintrag[]): Chip[] => l.map((e) => ({ key: e.key, label: e.label, ton: "warnung" }));
  const an = (l: Eintrag[]) => l.filter((e) => (werte[e.key] ?? 0) > 0).map((e) => e.key);
  const setze = (l: Eintrag[]) => (keys: string[]) => {
    for (const e of l) {
      const war = (werte[e.key] ?? 0) > 0;
      const ist = keys.includes(e.key);
      if (ist && !war) onChange(e.key, 1);
      if (!ist && war) onChange(e.key, 0);
    }
  };
  return (
    <EditSheet title={titel} open={open} onClose={onClose} instant>
      {jetzt && jetzt.length > 0 && (
        <>
          <p className="blatt-label">{jetztLabel ?? "Passt zu jetzt"}</p>
          <ChipWahl label="Passt zu jetzt" mehrfach optionen={chips(jetzt)} gewaehlt={an(jetzt)} onChange={setze(jetzt)} />
          <p className="blatt-label">Sonst oft</p>
        </>
      )}
      <ChipWahl label={titel} mehrfach optionen={chips([...haeufig, ...(mehr ? weitere : [])])} gewaehlt={an([...haeufig, ...weitere])} onChange={setze([...haeufig, ...(mehr ? weitere : [])])} />
      {weitere.length > 0 && (
        <button type="button" className="btn btn-link blatt-mehr" onClick={() => setMehr(!mehr)} aria-expanded={mehr}>
          {mehr ? "Weniger anzeigen" : `Weitere anzeigen (${weitere.length})`}
        </button>
      )}
      {gewaehlt.length > 0 && <p className="blatt-label">Wie stark?</p>}
      <div className="blatt-staerke">
        {gewaehlt.map((e) => (
          <SegmentWahl key={e.key} kompakt label={e.label} levels={STUFEN} value={werte[e.key]} onChange={(v) => onChange(e.key, v)} />
        ))}
      </div>
    </EditSheet>
  );
}

export function GewohnheitenBlatt({ open, onClose, optionen, weitere, gewaehlt, onToggle, details, onSauna, hinweis }: {
  open: boolean; onClose: () => void; optionen: Chip[]; weitere: Chip[]; gewaehlt: string[]; onToggle: (key: string) => void;
  details: HabitDetails; onSauna: (patch: Partial<SaunaDetails>) => void; hinweis?: string;
}) {
  const [mehr, setMehr] = useState(false);
  const liste = [...optionen, ...(mehr ? weitere : [])];
  return (
    <EditSheet title="Gewohnheiten" open={open} onClose={onClose} instant>
      <ChipWahl label="Gewohnheiten" mehrfach optionen={liste} gewaehlt={gewaehlt} onChange={(keys) => {
        const diff = [...liste.map((c) => c.key)].filter((k) => keys.includes(k) !== gewaehlt.includes(k));
        diff.forEach(onToggle);
      }} />
      {weitere.length > 0 && (
        <button type="button" className="btn btn-link blatt-mehr" onClick={() => setMehr(!mehr)} aria-expanded={mehr}>
          {mehr ? "Weniger anzeigen" : `Weitere anzeigen (${weitere.length})`}
        </button>
      )}
      {gewaehlt.includes("sauna") && (
        <>
          <p className="blatt-label">Sauna · Gänge</p>
          <ChipWahl label="Sauna Gänge" optionen={SAUNA_GAENGE.map((g) => ({ key: g, label: g }))} gewaehlt={details.sauna?.gaenge ? [details.sauna.gaenge] : []} onChange={(k) => onSauna({ gaenge: k[0] })} />
          <p className="blatt-label">Sauna · Wann</p>
          <ChipWahl label="Sauna Zeitpunkt" optionen={SAUNA_WANN.map((w) => ({ key: w, label: WANN_LABEL[w] }))} gewaehlt={details.sauna?.wann ? [details.sauna.wann] : []} onChange={(k) => onSauna({ wann: k[0] })} />
          <ChipWahl label="Kältebecken" mehrfach optionen={[{ key: "kb", label: "Danach Kältebecken" }]} gewaehlt={details.sauna?.kaeltebecken ? ["kb"] : []} onChange={(k) => onSauna({ kaeltebecken: k.includes("kb") })} />
        </>
      )}
      {hinweis && <p className="meta">{hinweis}</p>}
    </EditSheet>
  );
}
