"use client";

// „Was gestern anders war“ (Konzept coach-gedaechtnis): erscheint auf der Detailseite, wenn der Wert unter (Ruhepuls: über)
// dem eigenen Bereich liegt. Gewohnheiten, Training, Symptome und Zyklus nebeneinander, mit der Stufe aus lib/ursachen.ts.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { loadHabits } from "@/lib/habits";
import type { Data } from "@/lib/insights";
import { loadGedaechtnis, musterAblehnen, stummeSchluessel } from "@/lib/coachGedaechtnis";
import { erklaere, MIN_NAECHTE, WERTE, type Grund, type WertKey } from "@/lib/ursachen";

const FMT: Record<WertKey, (v: number) => string> = {
  schlaf: (v) => String(Math.round(v)),
  hrv: (v) => `${Math.round(v)} ms`,
  ruhepuls: (v) => `${Math.round(v)}`,
};
const CHIP: Record<string, string> = { wirkt: "wirkt bei dir", zu_frueh: `zeigt sich ab ${MIN_NAECHTE} Nächten`, kein_unterschied: "kein Unterschied" };

export default function UrsachenKarte({ data, day, werte }: { data: Data; day: string; werte: WertKey[] }) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [stumm, setStumm] = useState<Set<string>>(new Set());
  useEffect(() => {
    const sb = supabase();
    if (sb) loadHabits(sb).then((h) => setLabels(Object.fromEntries(h.map((x) => [x.key, x.label])))).catch(() => undefined);
    loadGedaechtnis().then((l) => setStumm(stummeSchluessel(l))).catch(() => undefined);
  }, []);
  const liste = useMemo(() => werte.map((w) => ({ w, e: erklaere(data, day, w, labels) })).filter((x) => x.e && x.e.gruende.length), [data, day, werte, labels]);
  if (!liste.length) return null;
  return (
    <>
      {liste.map(({ w, e }) => {
        const top = e!.genannt.find((g) => g.art !== "zyklus" && g.mit !== null && g.ohne !== null && !stumm.has(`${g.key}:${w}`));
        const fmt = FMT[w];
        const diff = top ? Math.abs((top.mit as number) - (top.ohne as number)) : 0;
        const hb = WERTE[w].hoeherBesser;
        return (
          <div key={w} className="ursachen">
            {top && (
              <section className="card">
                <h2 className="ursachen-titel">
                  Nach {top.nach} {hb ? "liegt" : "liegt"} {WERTE[w].detail} etwa {fmt(diff).replace(/ ms$/, " ms")} {hb ? "tiefer" : "höher"}
                </h2>
                <div className="ursachen-balken" role="img" aria-label={`${WERTE[w].label} nach ${top.nach} ${fmt(top.mit as number)}, sonst ${fmt(top.ohne as number)}`}>
                  {([["Nach " + top.nach, top.mit as number], ["Sonst", top.ohne as number]] as [string, number][]).map(([l, v]) => (
                    <div key={l} className="ursachen-zeile">
                      <span>{l}</span>
                      <i style={{ width: `${Math.max(8, (v / Math.max(top.mit as number, top.ohne as number)) * 100)}%` }} />
                      <b>{fmt(v)}</b>
                    </div>
                  ))}
                </div>
                <span className="meta">Grundlage {top.nMit} Nächte mit, {top.nOhne} ohne</span>
              </section>
            )}
            <section className="card">
              <h2 className="ursachen-titel">Was gestern anders war{liste.length > 1 ? ` · ${WERTE[w].label}` : ""}</h2>
              <div className="ursachen-liste">
                {e!.gruende.map((g) => (
                  <Zeile key={g.key} g={g} wert={w} stumm={stumm.has(`${g.key}:${w}`)} onNein={() => { musterAblehnen(`${g.key}:${w}`, `${g.nach} und ${WERTE[w].label}`); setStumm((s) => new Set(s).add(`${g.key}:${w}`)); }} />
                ))}
              </div>
              <Link className="settings-link" href={`/coach?frage=${encodeURIComponent(`Warum ist ${WERTE[w].detail} heute ${WERTE[w].hoeherBesser ? "niedriger" : "höher"} als sonst?`)}`}>Frag den Coach</Link>
            </section>
          </div>
        );
      })}
    </>
  );
}

function Zeile({ g, wert, stumm, onNein }: { g: Grund; wert: WertKey; stumm: boolean; onNein: () => void }) {
  const zyklus = g.art === "zyklus";
  const chip = stumm ? "Stimmt nicht" : zyklus ? g.detail : CHIP[g.stufe];
  return (
    <div className="ursachen-reihe">
      <span className="ursachen-name">{zyklus ? g.label : g.label}</span>
      <span className={"ursachen-chip" + (zyklus ? " zyklus" : g.stufe === "wirkt" && !stumm ? " wirkt" : "")}>{chip}</span>
      {g.stufe === "wirkt" && !zyklus && !stumm && (
        <button type="button" className="ursachen-nein" onClick={onNein} aria-label={`${g.label} und ${WERTE[wert].label}: stimmt nicht`}>Stimmt nicht</button>
      )}
    </div>
  );
}
