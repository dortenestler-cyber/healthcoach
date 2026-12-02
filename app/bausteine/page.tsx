"use client";

import { useState } from "react";
import PageHead from "@/components/PageHead";
import Icon, { type IconName } from "@/components/ui/Icon";
import { ErfassenGruppe, ErfassenZeile } from "@/components/ui/Erfassen";
import SegmentWahl from "@/components/ui/SegmentWahl";
import ChipWahl from "@/components/ui/ChipWahl";
import Schrittwahl from "@/components/ui/Schrittwahl";
import { CHECKIN_LEVELS } from "@/lib/catalog";

// Bausteine-Seite (Paket A): zeigt das Fundament mit Beispieldaten. Keine Navigation, nur über /bausteine.
const ICONS: IconName[] = ["sun", "kettlebell", "zyklus", "puls", "plus", "minus", "haken", "weiter", "tropfen", "mond", "tablette", "glas", "flasche", "tasse", "wein", "waage", "warnung", "blatt", "ziel", "welle", "kalender", "suche", "raster", "schliessen"];

export default function Bausteine() {
  const [energie, setEnergie] = useState<number | null>(4);
  const [schlaf, setSchlaf] = useState<number | null>(null);
  const [kg, setKg] = useState(63.4);
  const [sport, setSport] = useState<string[]>(["kettlebell"]);
  const [dauer, setDauer] = useState<string[]>(["45"]);
  const [sym, setSym] = useState<string[]>(["kopf"]);
  return (
    <>
      <PageHead title="Bausteine" />
      <p className="meta">Alle Werte sind Beispieldaten.</p>

      <ErfassenGruppe titel="Körper" zaehler="2 von 3">
        <ErfassenZeile icon="tropfen" ton="blutung" titel="Blutung" text="Zyklustag 3 · Menstruation" rechts="leer" />
        <ErfassenZeile icon="warnung" ton="warnung" titel="Symptome" text="Kopfschmerz leicht, Müdigkeit" />
        <ErfassenZeile icon="waage" titel="Gewicht" text="Trend stabil" wert="63,4 kg" wertText="heute früh" />
      </ErfassenGruppe>
      <ErfassenGruppe titel="Tag" zaehler="2 von 3">
        <ErfassenZeile icon="sun" ton="erholung" titel="Check-in" text="Energie gut · Schlaf mittel" rechts="erledigt" />
        <ErfassenZeile icon="glas" ton="wasser" titel="Getränke" text="Ziel 2,5 L" wert="1,6 L" leiste={62} />
        <ErfassenZeile icon="kettlebell" ton="training" titel="Training" text="Kettlebell · 45 Min" rechts="erledigt" />
        <ErfassenZeile icon="mond" titel="Tagesabschluss" text="Ab 17 Uhr" gedimmt />
      </ErfassenGruppe>

      <section className="card">
        <h2>Segmente</h2>
        <SegmentWahl label="Energie" levels={CHECKIN_LEVELS} value={energie} onChange={setEnergie} />
        <SegmentWahl label="Schlafgefühl" levels={CHECKIN_LEVELS} value={schlaf} onChange={setSchlaf} enden={["1 · sehr niedrig", "5 · sehr gut"]} />
      </section>

      <section className="card">
        <h2>Schritt-Wähler</h2>
        <Schrittwahl label="Gewicht" value={kg} step={0.1} min={30} max={250} einheit="kg" onChange={setKg} />
      </section>

      <section className="card">
        <h2>Chips</h2>
        <ChipWahl label="Sportart" optionen={[{ key: "kettlebell", label: "Kettlebell" }, { key: "bouldern", label: "Bouldern" }, { key: "karate", label: "Karate" }]} gewaehlt={sport} onChange={setSport} />
        <div style={{ height: 12 }} />
        <ChipWahl label="Dauer in Minuten" optionen={["15", "30", "45", "60", "90"].map((k) => ({ key: k, label: k }))} gewaehlt={dauer} onChange={setDauer} />
        <div style={{ height: 12 }} />
        <ChipWahl label="Symptome" mehrfach optionen={[{ key: "kopf", label: "Kopfschmerz", ton: "warnung" }, { key: "muede", label: "Müdigkeit", ton: "warnung" }, { key: "bauch", label: "Bauch" }]} gewaehlt={sym} onChange={setSym} />
      </section>

      <section className="card">
        <h2>Icons</h2>
        <div className="chips">
          {ICONS.map((n) => (
            <span key={n} className="erf-ico" title={n}><Icon name={n} size={24} /></span>
          ))}
        </div>
      </section>
    </>
  );
}
