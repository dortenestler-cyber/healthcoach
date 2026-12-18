"use client";

// Rechte Spalte des Baukastens: Dauer, Körperfigur (nur bei Kraft) und Erholungsraster der Planwoche.
import MuskelKarte from "@/components/training/kraft/MuskelKarte";
import { muskelName, stufe, zeilenAus } from "@/lib/muskeln";
import { WEEKDAY_LABELS } from "@/lib/training";
import type { Raster, Zelle } from "@/lib/wochenRaster";

const ZELLE: Record<Zelle, string> = { frei: "", last: "Last", muede: "müde", konflikt: "Last" };
const aufzaehlung = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]}` : n[0] ?? "");
const stundenText = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}` : `${min} min`);

export default function Folgen({ minEinheit, minWoche, plan, raster, tage, tagWarnung, gewTag }: {
  minEinheit: number; minWoche: number; plan: Record<string, number>; raster: Raster; tage: string[]; tagWarnung: string | null; gewTag: string | null;
}) {
  const stufen: Record<string, number> = {};
  for (const k of Object.keys(plan)) if (plan[k] >= 1) stufen[k] = stufe(plan[k]);
  const keys = Object.keys(stufen).sort((a, b) => stufen[b] - stufen[a]);
  const zeilen = zeilenAus(stufen, (k) => (stufen[k] > 0.66 ? "hoch" : stufen[k] > 0.33 ? "mittel" : "leicht"));
  const spitze = aufzaehlung(keys.slice(0, 2).map(muskelName));
  const kw = raster.konflikte;
  const satz = kw.length
    ? `${aufzaehlung(Array.from(new Set(kw.map((k) => muskelName(k.muskel)))).slice(0, 3))} ${kw.length === 1 ? "ist" : "sind"} am ${WEEKDAY_LABELS[Math.max(0, tage.indexOf(kw[0].tag))]} noch müde.`
    : "Alle Muskeln sind rechtzeitig erholt.";
  return (
    <aside className="bk-folgen" aria-label="Folgen der Planung">
      <div className="card bk-kpis">
        <div className="bk-kpi"><small>Dauer</small><b>{minEinheit}<em> min</em></b></div>
        <div className="bk-kpi"><small>Woche geplant</small><b>{stundenText(minWoche)}</b></div>
        {tagWarnung && <p className="bk-warn" role="status">{tagWarnung}</p>}
      </div>
      {keys.length > 0 && <MuskelKarte stufen={stufen} zeilen={zeilen} kopf="Muskelbelastung" titel={`Die Einheit belastet vor allem ${spitze}.`} />}
      {raster.muskeln.length > 0 && (
        <section className="card bk-raster-karte" aria-label="Erholung über die Woche">
          <span className="eyebrow">Erholung über die Woche</span>
          <h3 className="card-title-lg unit-sentence">{satz}</h3>
          <div className="bk-er">
            <span />
            {WEEKDAY_LABELS.map((t, i) => <span key={t} className={`bk-er-tag${gewTag === tage[i] ? " gewaehlt" : ""}`}>{t}</span>)}
            {raster.muskeln.slice(0, 8).map((m) => (
              <div className="bk-er-zeile" key={m}>
                <span>{muskelName(m)}</span>
                {raster.zellen[m].map((z, i) => <i key={i} data-z={z} title={`${muskelName(m)} ${WEEKDAY_LABELS[i]}: ${ZELLE[z] || "frei"}`}>{ZELLE[z]}</i>)}
              </div>
            ))}
          </div>
        </section>
      )}
    </aside>
  );
}
