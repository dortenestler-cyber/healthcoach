"use client";

// Auswertungen nach HealthFit: Fitness und Form, Pulszonen-Trend, Nutzen je Einheit, Jahresvergleich.
import { useEffect, useMemo, useState } from "react";
import { grownHeight, linear, niceTicks } from "@/components/charts/scale";
import { useChartWidth } from "@/components/charts/useChartWidth";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import type { Data } from "@/lib/insights";
import { SPORTS, sportOf } from "@/lib/training";
import { cardioFokus } from "@/lib/cardioFokus";
import { sleepScores } from "@/lib/schlaf";
import { tiredCheck } from "@/lib/belastungZeit";
import { loadByDay } from "@/lib/today";
import { weekLoad } from "@/lib/trainingLoad";
import {
  empfehlungen,
  prognoseOhneTraining,
  STAND_NAMEN,
  wochenZiel,
  fitnessForm,
  FORM_NAMEN,
  formSatz,
  formZustand,
  jahresvergleich,
  nutzenOf,
  NUTZEN_NAMEN,
  zonenSatz,
  zonenTrend,
  type MonatSumme,
} from "@/lib/formAuswertung";

const MONATE = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
const kurz = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.`;
const r0 = (v: number) => Math.round(v);
const PAD_R = 34;

// Fitness (durchgezogen) und Ermüdung (gestrichelt) der letzten 90 Tage, Form als Zahl
export function FitnessFormCard({ today, data, alltag }: { today: string; data: Data; alltag: boolean }) {
  const { punkte, enough } = useMemo(() => fitnessForm(today, data, alltag), [today, data, alltag]);
  const { ref, w: W } = useChartWidth();
  const H = grownHeight(150, W);
  const now = punkte[punkte.length - 1];
  const prog = useMemo(() => (enough && punkte.length ? prognoseOhneTraining(punkte[punkte.length - 1]) : []), [punkte, enough]);
  const n = punkte.length + prog.length;
  const top = Math.max(20, ...punkte.flatMap((p) => [p.fitness, p.ermuedung]));
  const ticks = niceTicks(0, top);
  const y = linear(0, ticks[ticks.length - 1] || 1, H - 22, 8);
  const x = (i: number) => 4 + (i / Math.max(1, n - 1)) * (W - PAD_R - 8);
  const path = (k: "fitness" | "ermuedung") => punkte.map((p, i) => `${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join(" ");
  return (
    <section className="card">
      <span className="eyebrow">Fitness und Form · 90 Tage</span>
      <p className="row-strong">{formSatz(now, enough)}</p>
      {enough && now && (
        <>
          <div className="card-row">
            <div className="stack"><span className="meta">Fitness</span><span className="metric-value">{r0(now.fitness)}</span></div>
            <div className="stack"><span className="meta">Ermüdung</span><span className="metric-value">{r0(now.ermuedung)}</span></div>
            <div className="stack right"><span className="meta">Form · {FORM_NAMEN[formZustand(now)]}</span><span className="metric-value">{now.form > 0 ? "+" : ""}{r0(now.form)}</span></div>
          </div>
          <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="cb cb-training" role="img" aria-label={`Fitness ${r0(now.fitness)}, Ermüdung ${r0(now.ermuedung)}, Form ${r0(now.form)} am ${kurz(now.day)}`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={0} x2={W - PAD_R} y1={y(t)} y2={y(t)} className="cb-grid" />
                <text x={W - PAD_R + 6} y={y(t) + 4} className="cb-tick">{t}</text>
              </g>
            ))}
            <polyline points={path("fitness")} className="cb-line fokus-line-fit" />
            <polyline points={path("ermuedung")} className="cb-line fokus-line-erm" />
            {prog.length > 0 && <polyline points={[punkte[punkte.length - 1].fitness, ...prog.map((p) => p.fitness)].map((v, i) => `${x(punkte.length - 1 + i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} className="cb-line fokus-line-prog" />}
            <text x={4} y={H - 4} className="cb-tick">{kurz(punkte[0].day)}</text>
            <text x={x(punkte.length - 1)} y={H - 4} textAnchor="middle" className="cb-tick cb-tick-strong">heute</text>
            {prog.length > 0 && <text x={W - PAD_R} y={H - 4} textAnchor="end" className="cb-tick">{kurz(prog[prog.length - 1].day)}</text>}
          </svg>
          <div className="fokus-legend">
            <span><i className="fokus-dot zone-bg-3" />Fitness (6 Wochen)</span>
            <span><i className="fokus-dot zone-bg-5" />Ermüdung (1 Woche)</span>
            {prog.length > 0 && <span>Gestrichelt: Fitness in 4 Wochen ohne Training, {r0(prog[prog.length - 1].fitness)}</span>}
          </div>
        </>
      )}
    </section>
  );
}

// Minuten je Pulszone und Woche, 26 Wochen
export function ZonenTrendCard({ today, data }: { today: string; data: Data }) {
  const wochen = useMemo(() => zonenTrend(today, data), [today, data]);
  const max = Math.max(...wochen.map((w) => w.min.reduce((a, b) => a + b, 0)), 1);
  const W = 280, H = 110, bw = W / wochen.length;
  const hat = wochen.some((w) => w.min.some((v) => v > 0));
  return (
    <section className="card">
      <span className="eyebrow">Pulszonen-Trend · 26 Wochen</span>
      <p className="row-strong">{zonenSatz(wochen)}</p>
      {hat && (
        <>
          <svg viewBox={`0 0 ${W} ${H + 14}`} className="fokus-days" role="img" aria-label={`Minuten je Pulszone und Woche, höchste Woche ${r0(max)} Minuten`}>
            {wochen.map((w, i) => {
              let yy = H;
              return (
                <g key={w.montag}>
                  {w.min.map((v, z) => {
                    const h = (v / max) * H;
                    yy -= h;
                    return h > 0 ? <rect key={z} className={`zone-fill-${z + 1}`} x={i * bw + 0.5} y={yy} width={Math.max(bw - 1, 1)} height={h} /> : null;
                  })}
                </g>
              );
            })}
            <line x1="0" x2={W} y1={H} y2={H} className="fokus-axis" />
            <text x="0" y={H + 11} className="fokus-tick">{kurz(wochen[0].montag)}</text>
            <text x={W} y={H + 11} textAnchor="end" className="fokus-tick">{kurz(wochen[wochen.length - 1].montag)}</text>
          </svg>
          <div className="fokus-legend">
            {[1, 2, 3, 4, 5].map((z) => (
              <span key={z}><i className={`fokus-dot zone-bg-${z}`} />Zone {z}</span>
            ))}
            <span>Höchste Woche {r0(max)} min</span>
          </div>
        </>
      )}
    </section>
  );
}

// Letzte Einheiten mit Last und Nutzen
export function NutzenCard({ data }: { data: Data }) {
  const rows = useMemo(
    () =>
      data.acts
        .filter((a) => (a.training_load ?? 0) > 0 && a.start_local)
        .sort((a, b) => (b.start_local ?? "").localeCompare(a.start_local ?? ""))
        .slice(0, 8)
        .map((a) => ({ a, n: nutzenOf(a) })),
    [data],
  );
  const mitNutzen = rows.filter((r) => r.n);
  const zahl = (k: string) => mitNutzen.filter((r) => r.n === k).length;
  const satz = !mitNutzen.length
    ? "Für den Nutzen je Einheit fehlen noch Einheiten mit Pulszonen."
    : `Von den letzten ${mitNutzen.length} Einheiten waren ${zahl("basis")} Basis, ${zahl("tempo")} Tempo und ${zahl("sprint")} Sprint.`;
  return (
    <section className="card">
      <span className="eyebrow">Nutzen je Einheit</span>
      <p className="row-strong">{satz}</p>
      {rows.length > 0 && (
        <div className="contrib">
          {rows.map(({ a, n }) => {
            const d = (a.start_local as string).slice(0, 10);
            return (
              <div key={a.activity_id} className="contrib-row">
                <div className="stack contrib-text">
                  <span className="row-strong">{a.name ?? SPORTS[sportOf(a)].label}</span>
                  <span className="meta">{kurz(d)} · Belastung {Math.round(a.training_load ?? 0)}{n ? ` · Nutzen: ${NUTZEN_NAMEN[n]}` : ""}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// Trainingslast je Monat: die letzten 12 Monate gegen die 12 davor. Lädt die Summen der letzten 2 Jahre.
export function JahresvergleichCard({ today }: { today: string }) {
  const [rows, setRows] = useState<{ start_local: string | null; training_load: number | null }[] | null>(null);
  useEffect(() => {
    const sb = supabase();
    if (!sb) {
      setRows([]);
      return;
    }
    sb.from("garmin_activities")
      .select("start_local, training_load")
      .gte("start_local", isoDay(daysAgo(730)))
      .not("training_load", "is", null)
      .range(0, 4999)
      .then((r: { data: unknown }) => setRows((r.data ?? []) as { start_local: string | null; training_load: number | null }[]));
  }, []);
  const { monate, ersterTag } = useMemo(() => jahresvergleich(today, rows ?? []), [today, rows]);
  const summe = (k: "dieses" | "voriges") => monate.reduce((s, m) => s + m[k], 0);
  const hatVorjahr = summe("voriges") > 0;
  const max = Math.max(...monate.flatMap((m: MonatSumme) => [m.dieses, m.voriges]), 1);
  const W = 280, H = 110, bw = W / 12;
  const satz = rows === null ? "Lädt …" : !hatVorjahr ? "Für den Jahresvergleich fehlt noch das Vorjahr." : (() => {
    const d = Math.round(((summe("dieses") - summe("voriges")) / summe("voriges")) * 100);
    return Math.abs(d) < 5 ? "Deine Trainingslast ist so hoch wie im Jahr davor." : `Deine Trainingslast liegt ${Math.abs(d)} % ${d > 0 ? "über" : "unter"} dem Jahr davor.`;
  })();
  return (
    <section className="card">
      <span className="eyebrow">Jahresvergleich · Trainingslast je Monat</span>
      <p className="row-strong">{satz}</p>
      {rows !== null && summe("dieses") > 0 && (
        <>
          <svg viewBox={`0 0 ${W} ${H + 14}`} className="fokus-days" role="img" aria-label={`Trainingslast je Monat, letzte 12 Monate gegen die 12 davor: ${r0(summe("dieses"))} gegen ${r0(summe("voriges"))}`}>
            {monate.map((m, i) => (
              <g key={i}>
                <rect className="zone-fill-1" x={i * bw + 1} y={H - (m.voriges / max) * H} width={bw / 2 - 1} height={(m.voriges / max) * H} rx={1.5} />
                <rect className="zone-fill-4" x={i * bw + bw / 2} y={H - (m.dieses / max) * H} width={bw / 2 - 1} height={(m.dieses / max) * H} rx={1.5} />
                <text x={i * bw + bw / 2} y={H + 11} textAnchor="middle" className="fokus-tick">{MONATE[m.monat].slice(0, 1)}</text>
              </g>
            ))}
            <line x1="0" x2={W} y1={H} y2={H} className="fokus-axis" />
          </svg>
          <div className="fokus-legend">
            <span><i className="fokus-dot zone-bg-4" />Letzte 12 Monate · {r0(summe("dieses"))}</span>
            <span><i className="fokus-dot zone-bg-1" />Die 12 davor · {r0(summe("voriges"))}</span>
            {ersterTag && !hatVorjahr && <span>Daten ab {kurz(ersterTag)}</span>}
          </div>
        </>
      )}
    </section>
  );
}

// Wochenlast, die die Fitness hält oder um etwa 5 % in 4 Wochen steigert, mit Empfehlungen
export function WochenZielCard({ today, data, alltag }: { today: string; data: Data; alltag: boolean }) {
  const z = useMemo(() => {
    const per = loadByDay(data.acts, alltag ? data.daily : undefined);
    return wochenZiel(today, per, weekLoad(today, data, alltag).sum);
  }, [today, data, alltag]);
  const { punkte, enough } = useMemo(() => fitnessForm(today, data, alltag), [today, data, alltag]);
  const tipps = useMemo(() => {
    const f = cardioFokus(today, data);
    const nights = [0, 1, 2].map((i) => sleepScores(data).get(new Date(new Date(today + "T12:00:00").getTime() - i * 86400000).toISOString().slice(0, 10))).filter((v): v is number => v != null);
    const schlaf = nights.length ? nights.reduce((a, b) => a + b, 0) / nights.length : null;
    const last = punkte[punkte.length - 1];
    return { halten: empfehlungen({ ziel: "halten", form: last ? formZustand(last) : null, mangel: f.mangel, muede: tiredCheck(data)(today), schlaf }), steigern: empfehlungen({ ziel: "steigern", form: last ? formZustand(last) : null, mangel: f.mangel, muede: tiredCheck(data)(today), schlaf }) };
  }, [today, data, punkte]);
  const [ziel, setZiel] = useState<"halten" | "steigern">("halten");
  const satz = !z || !enough ? "Für dein Wochenziel fehlen noch 4 Wochen Daten." : z.stand === "erreicht" ? "Du hast diese Woche schon genug für deine Fitness." : z.stand === "auf-kurs" ? "Diese Woche bist du auf Kurs." : `Noch ${Math.max(0, (ziel === "halten" ? z.halten : z.steigern) - z.diese)} bis zum Wochenziel.`;
  return (
    <section className="card">
      <span className="eyebrow">Wochenlast für deine Fitness</span>
      <p className="row-strong">{satz}</p>
      {z && enough && (
        <>
          <div className="segmented" role="group" aria-label="Ziel">
            <button type="button" aria-pressed={ziel === "halten"} onClick={() => setZiel("halten")}>Halten</button>
            <button type="button" aria-pressed={ziel === "steigern"} onClick={() => setZiel("steigern")}>Steigern</button>
          </div>
          <div className="card-row">
            <div className="stack"><span className="meta">{ziel === "halten" ? "Haltewert" : "Ziel für +5 % in 4 Wochen"}</span><span className="metric-value">{ziel === "halten" ? z.halten : z.steigern}</span></div>
            <div className="stack"><span className="meta">Diese Woche</span><span className="metric-value">{z.diese}</span></div>
            <div className="stack right"><span className="meta">Stand</span><span className="metric-value">{STAND_NAMEN[z.stand]}</span></div>
          </div>
          <ul className="fokus-tipps">
            {tipps[ziel].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
