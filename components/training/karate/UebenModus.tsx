"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PageHead from "@/components/PageHead";
import Icon from "@/components/ui/Icon";
import { STATUS_WORT, type Status } from "@/lib/karate/programm";
import { waehleGrundschule, type Technik } from "@/lib/karate/grundschule";
import { useGrundschule } from "@/lib/karate/uebung";
import TechnikFigur from "@/components/training/karate/TechnikFigur";
import { TechnikPhasen } from "@/components/training/karate/GrundschuleView";

const ZIEL = 10; // Wiederholungen je Seite
const PAUSE = 45; // Sekunden

// Üben: eine Technik im Fokus, Wiederholungen zählen (rechts und links getrennt), Pausen-Timer, danach „Was saß?“
export default function UebenModus() {
  const g = useGrundschule();
  const [auswahl, setAuswahl] = useState<Technik[] | null>(null);
  const [i, setI] = useState(0);
  const [seite, setSeite] = useState<"rechts" | "links">("rechts");
  const [zaehler, setZaehler] = useState<Record<string, { rechts: number; links: number }>>({});
  const [ende, setEnde] = useState<number | null>(null); // Pause bis (Endzeit, übersteht gesperrten Bildschirm)
  const [rest, setRest] = useState(0);
  const [fertig, setFertig] = useState(false);

  // Auswahl einmal beim Start
  useEffect(() => {
    if (!g.fertig || auswahl) return;
    setAuswahl(waehleGrundschule(g.ziel, g.stufe, g.zuletzt, g.verletzt));
  }, [g.fertig, auswahl, g.ziel, g.stufe, g.zuletzt, g.verletzt]);

  useEffect(() => {
    if (!ende) return;
    const t = setInterval(() => {
      const r = Math.max(0, Math.ceil((ende - Date.now()) / 1000));
      setRest(r);
      if (r === 0) {
        setEnde(null);
        if ("vibrate" in navigator) navigator.vibrate?.(200);
      }
    }, 250);
    return () => clearInterval(t);
  }, [ende]);

  if (!g.fertig || !auswahl) return <PageHead title="Üben" tone="training" />;
  if (!auswahl.length) {
    return (
      <>
        <PageHead title="Üben" tone="training" />
        <section className="card"><p>Heute ist nichts zum Üben ausgewählt.</p><Link href="/training/karate/grundschule" className="btn btn-dark">Alle Techniken</Link></section>
      </>
    );
  }

  const speichere = async (t: Technik) => {
    const z = zaehler[t.key];
    const n = z ? z.rechts + z.links : 0;
    if (n > 0) await g.ueben(t.key, n);
    setZaehler((m) => ({ ...m, [t.key]: { rechts: 0, links: 0 } }));
  };

  if (fertig) {
    return (
      <>
        <PageHead title="Was saß heute?" tone="training" />
        {g.fehler && <p className="alert" role="alert">{g.fehler}</p>}
        <section className="card">
          {auswahl.map((t) => (
            <div key={t.key} className="gs-sass">
              <b>{t.name}</b>
              <div className="segmented" role="group" aria-label={`${t.name}: Stufe`}>
                {(["offen", "uebe", "sitzt"] as Status[]).map((x) => (
                  <button key={x} type="button" aria-pressed={g.stufe(t.key) === x} onClick={() => g.setzeStufe(t.key, x)}>{x === "uebe" ? "übe ich" : STATUS_WORT[x]}</button>
                ))}
              </div>
            </div>
          ))}
        </section>
        <Link href="/training/karate/grundschule" className="btn btn-dark">Fertig</Link>
      </>
    );
  }

  const t = auswahl[i];
  const z = zaehler[t.key] ?? { rechts: 0, links: 0 };
  const n = z[seite];
  const plus = () => {
    setZaehler((m) => ({ ...m, [t.key]: { ...z, [seite]: n + 1 } }));
    if (navigator.vibrate) navigator.vibrate(10);
  };
  const weiter = async () => {
    await speichere(t);
    setEnde(null);
    if (i + 1 < auswahl.length) {
      setI(i + 1);
      setSeite("rechts");
    } else setFertig(true);
  };
  const pause = () => {
    setRest(PAUSE);
    setEnde(Date.now() + PAUSE * 1000);
  };

  return (
    <>
      <Link href="/training/karate/grundschule" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Grundschule</Link>
      <PageHead title={t.name} sub={`Üben · ${i + 1} von ${auswahl.length}`} tone="training" />
      {g.fehler && <p className="alert" role="alert">{g.fehler}</p>}
      <section className="card gs-gross">
        <TechnikFigur pose={t.phasen[2]} fokus={t.fokus} />
        <span className="meta">{t.de}</span>
        <TechnikPhasen t={t} />
        <ul className="gs-merk">{t.merk.slice(0, 2).map((m) => <li key={m}>{m}</li>)}</ul>
      </section>
      <div className="segmented" role="group" aria-label="Seite">
        {(["rechts", "links"] as const).map((x) => (
          <button key={x} type="button" aria-pressed={seite === x} onClick={() => setSeite(x)}>{x === "rechts" ? "Rechts" : "Links"} {z[x] ? `· ${z[x]}` : ""}</button>
        ))}
      </div>
      <section className="card gs-zaehler">
        <div className="gs-zahl" aria-live="polite">{n}<span> / {ZIEL}</span></div>
        <span className="meta">Wiederholungen · {seite === "rechts" ? "rechts" : "links"}</span>
      </section>
      <button type="button" className="btn btn-dark gs-plus" onClick={plus}>+ 1 zählen</button>
      <div className="card-row">
        <button type="button" className="btn btn-link" disabled={n === 0} onClick={() => setZaehler((m) => ({ ...m, [t.key]: { ...z, [seite]: Math.max(0, n - 1) } }))}>Rückgängig</button>
        <button type="button" className="btn btn-link" onClick={ende ? () => setEnde(null) : pause}>{ende ? `Pause ${String(Math.floor(rest / 60)).padStart(2, "0")}:${String(rest % 60).padStart(2, "0")} · stoppen` : `Pause ${PAUSE} s`}</button>
      </div>
      <div className="edit-sheet-actions">
        <button type="button" className="btn btn-soft" onClick={() => i > 0 && (speichere(t), setI(i - 1))} disabled={i === 0}>Zurück</button>
        <button type="button" className="btn btn-dark" onClick={weiter}>{i + 1 < auswahl.length ? "Nächste" : "Fertig"}</button>
      </div>
    </>
  );
}
