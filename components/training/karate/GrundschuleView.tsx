"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import PageHead from "@/components/PageHead";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { Pille, PillenZeile } from "@/components/ui/Pille";
import { useAnsicht } from "@/lib/ansicht";
import { STATUS_WORT, type Status } from "@/lib/karate/programm";
import { T_GRUPPEN, TECHNIKEN, naechsterGrad, type Technik, type TGruppe } from "@/lib/karate/grundschule";
import { useGrundschule, vorTagen } from "@/lib/karate/uebung";
import TechnikFigur from "@/components/training/karate/TechnikFigur";

const MARK: Record<Status, string> = { offen: "offen", uebe: "◐ übe ich", sitzt: "✓ sitzt" };

export function TechnikPhasen({ t }: { t: Technik }) {
  return (
    <div className="gs-phasen">
      {t.phasen.map((p, i) => (
        <figure key={i}>
          <TechnikFigur pose={p} fokus={t.fokus} />
          <figcaption><b>{i + 1}</b> {t.labels[i]}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function TechnikBlatt({ t, offen, onClose, g }: { t: Technik | null; offen: boolean; onClose: () => void; g: ReturnType<typeof useGrundschule> }) {
  // Notiz-Text lebt im Blatt, gespeichert wird beim Verlassen des Feldes
  const [entwurf, setEntwurf] = useState<{ key: string; text: string } | null>(null);
  if (!t) return <EditSheet title="" open={false} onClose={onClose} instant>{null}</EditSheet>;
  const s = g.stufe(t.key);
  const text = entwurf?.key === t.key ? entwurf.text : g.notizen[t.key] ?? "";
  return (
    <EditSheet title={t.name} open={offen} onClose={onClose} instant>
      <p className="meta">{t.de}</p>
      <TechnikPhasen t={t} />
      <h3 className="eyebrow">Worauf achten</h3>
      <ul className="gs-merk">{t.merk.map((m) => <li key={m}>{m}</li>)}</ul>
      <div className="segmented" role="group" aria-label="Stufe">
        {(["offen", "uebe", "sitzt"] as Status[]).map((x) => (
          <button key={x} type="button" aria-pressed={s === x} onClick={() => g.setzeStufe(t.key, x)}>{x === "uebe" ? "übe ich" : STATUS_WORT[x]}</button>
        ))}
      </div>
      <div className="card-row">
        <span className="meta">{vorTagen(g.zuletzt[t.key], g.heute)}{g.heuteReps(t.key) ? ` · heute ${g.heuteReps(t.key)} Wdh.` : ""}</span>
        <button type="button" className="btn btn-soft" onClick={() => g.ueben(t.key, 0)}>Heute geübt</button>
      </div>
      <textarea
        className="input"
        rows={2}
        placeholder="Notiz, z. B. Hüfte früher eindrehen"
        aria-label={`Notiz zu ${t.name}`}
        value={text}
        onChange={(e) => setEntwurf({ key: t.key, text: e.target.value })}
        onBlur={() => entwurf && entwurf.key === t.key && g.speichereNotiz(t.key, entwurf.text)}
      />
    </EditSheet>
  );
}

export default function GrundschuleView() {
  const g = useGrundschule();
  const [gruppe, setGruppe] = useAnsicht<TGruppe>("karate.grundschule.gruppe", "Stände");
  const [offen, setOffen] = useState<string | null>(null);
  const liste = useMemo(() => TECHNIKEN.filter((t) => t.gruppe === gruppe).sort((a, b) => b.abKyu - a.abKyu), [gruppe]);
  const gewaehlt = TECHNIKEN.find((t) => t.key === offen) ?? null;
  const sitzt = TECHNIKEN.filter((t) => g.stufe(t.key) === "sitzt").length;

  return (
    <>
      <Link href="/training/karate" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Karate</Link>
      <PageHead title="Grundschule" tone="training" />
      {g.fehler && <p className="alert" role="alert">{g.fehler}</p>}

      <Link href="/training/karate/ueben" className="btn btn-dark">Üben starten</Link>

      <section className="card" aria-label="Techniken">
        <PillenZeile label="Gruppe wählen" scroll>
          {T_GRUPPEN.map((x) => (
            <Pille key={x} an={gruppe === x} onClick={() => setGruppe(x)} art="abschnitt">{x}</Pille>
          ))}
        </PillenZeile>
        <div className="card-row"><h2>{gruppe}</h2><span className="meta">{sitzt} von {TECHNIKEN.length} sitzen</span></div>
        <div className="gs-liste">
          {liste.map((t) => {
            const s = g.stufe(t.key);
            const spaeter = !naechsterGrad(t, g.ziel);
            return (
              <button key={t.key} type="button" className="gs-zeile" data-spaeter={spaeter || undefined} onClick={() => setOffen(t.key)} aria-label={`${t.name}: ${STATUS_WORT[s]}. Öffnen.`}>
                <span className="gs-mini"><TechnikFigur pose={t.phasen[2]} fokus={t.fokus} /></span>
                <span className="gs-text">
                  <b>{t.name}</b>
                  <span className="meta">{t.de}</span>
                  <span className="meta">{spaeter ? `ab ${t.abKyu}. Kyu · ` : ""}{vorTagen(g.zuletzt[t.key], g.heute)}</span>
                </span>
                <span className="gs-stufe" data-state={s}>{MARK[s]}</span>
              </button>
            );
          })}
        </div>
      </section>

      <TechnikBlatt t={gewaehlt} offen={!!gewaehlt} onClose={() => setOffen(null)} g={g} />
    </>
  );
}
