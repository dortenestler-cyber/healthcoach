"use client";

// Trainingsplan als Zeitstrahl (Standard) und als Kalender. Gemeinsame Bausteine: Wochenbalken mit Phasenband,
// Einheit mit Symbol und Dauerbalken. Antippen einer Einheit meldet (Woche, Tag) an die Seite.
import { isoDay } from "@/lib/dates";
import { projectedPhase } from "@/lib/cycle";
import type { Diary } from "@/lib/insights";
import { healthEffect, WEEKDAY_LABELS } from "@/lib/training";
import type { Illness, Injury } from "@/lib/health";
import SportIcon from "@/components/ui/SportIcon";
import { PHASE4_LABEL, phase4Of, type Phase4 } from "@/components/zyklus/CycleRing";
import { einheitTag, entlastungsWochen, planFarbe, planStufe, sportCore, sportLabel, wochenMinuten, type PlanEinheit, type TrainingPlan } from "@/lib/trainingsplan";

export type Auswahl = { woche: number; tag: number };
type Gesundheit = { illness: Illness | null; injuries: Injury[] };
type Props = { plan: TrainingPlan; diary: Diary[]; auswahl: Auswahl | null; onPick: (a: Auswahl) => void; gesundheit: Gesundheit; markiert?: Record<string, "neu" | "alt"> };

const kurzTag = (day: string) => Number(day.slice(8, 10));
const phaseVon = (day: string, diary: Diary[]): Phase4 | null => (diary.length ? phase4Of(projectedPhase(day, isoDay(), diary).phase) : null);

function Stufen({ stufe }: { stufe: 1 | 2 | 3 }) {
  return (
    <span className="plan-stufen" aria-hidden="true">
      {[1, 2, 3].map((i) => <i key={i} className={i <= stufe ? "an" : ""} />)}
    </span>
  );
}

function Symbol({ e, klein }: { e: PlanEinheit; klein?: boolean }) {
  return (
    <span className={"plan-symbol" + (klein ? " plan-symbol-klein" : "")} style={{ background: planFarbe(e.sport) }}>
      <SportIcon sport={sportCore(e.sport)} size={klein ? 16 : 20} />
    </span>
  );
}

// Wochenbalken: Höhe = Minuten, Entlastungswochen in Sage, darunter das Zyklusband
export function WochenBalken({ plan, diary, woche, onWoche }: { plan: TrainingPlan; diary: Diary[]; woche: number; onWoche: (n: number) => void }) {
  const max = Math.max(1, ...plan.wochen.map(wochenMinuten));
  const leicht = entlastungsWochen(plan);
  const tage: Phase4[] = [];
  if (diary.length) for (const w of plan.wochen) for (let t = 1; t <= 7; t++) { const p = phaseVon(einheitTag(plan.start, w.nr, t), diary); if (p) tage.push(p); }
  return (
    <div>
      <div className="plan-balken" role="group" aria-label="Woche wählen">
        {plan.wochen.map((w) => (
          <button key={w.nr} type="button" className={"plan-balken-spalte" + (w.nr === woche ? " an" : "")} aria-pressed={w.nr === woche} aria-label={`Woche ${w.nr}, ${wochenMinuten(w)} Minuten${leicht.has(w.nr) ? ", leichter" : ""}`} onClick={() => onWoche(w.nr)}>
            <i className={leicht.has(w.nr) ? "leicht" : ""} style={{ height: `${Math.max(8, (wochenMinuten(w) / max) * 64)}px` }} />
            <b>W{w.nr}</b>
          </button>
        ))}
      </div>
      {tage.length > 0 && (
        <div className="plan-band" aria-hidden="true">
          {tage.map((p, i) => <i key={i} className={"plan-band-" + p} />)}
        </div>
      )}
      <div className="chips plan-key">
        {(Object.keys(PHASE4_LABEL) as Phase4[]).filter((p) => tage.includes(p)).map((p) => <span key={p} className={"chip plan-key-" + p}>{PHASE4_LABEL[p]}</span>)}
        {leicht.size > 0 && <span className="chip chip-ok">Entlastung</span>}
      </div>
    </div>
  );
}

export function PlanZeitstrahl({ plan, diary, auswahl, onPick, gesundheit, woche, markiert }: Props & { woche: number }) {
  const w = plan.wochen.find((x) => x.nr === woche) ?? plan.wochen[0];
  const heute = isoDay();
  return (
    <div className="plan-strahl">
      {WEEKDAY_LABELS.map((lbl, i) => {
        const tag = i + 1;
        const day = einheitTag(plan.start, w.nr, tag);
        const e = w.einheiten.find((x) => x.tag === tag);
        const ph = phaseVon(day, diary);
        const id = `${w.nr}-${tag}`;
        return (
          <div key={tag} className={"plan-tag-zeile" + (e ? "" : " frei") + (day === heute ? " heute" : "")}>
            <div className="plan-datum"><b>{kurzTag(day)}.</b>{lbl}</div>
            <div className={"plan-knoten" + (ph ? " plan-band-" + ph : "")} aria-hidden="true" />
            {e ? (() => {
              const eff = healthEffect(sportCore(e.sport), day, gesundheit.illness, gesundheit.injuries);
              const pause = eff?.kind === "pause" || eff?.kind === "gesperrt";
              return (
                <button type="button" className={"plan-karte" + (pause ? " plan-pause" : "") + (auswahl?.woche === w.nr && auswahl.tag === tag ? " an" : "") + (markiert?.[id] ? " plan-" + markiert[id] : "")} onClick={() => onPick({ woche: w.nr, tag })} aria-label={`${lbl} ${kurzTag(day)}. ${sportLabel(e.sport)}, ${e.min} Minuten${e.leicht ? ", leicht" : ""}. Öffnen`}>
                  <span className="plan-karte-kopf">
                    <Symbol e={e} />
                    <b>{sportLabel(e.sport)}</b>
                    <span className="plan-sub">{e.min} Min{e.leicht ? " · leicht" : ""}</span>
                  </span>
                  <span className="plan-dauer"><i style={{ width: `${Math.min(100, (e.min / 90) * 100)}%`, background: planFarbe(e.sport), opacity: e.leicht ? 0.55 : 1 }} /></span>
                  {eff && <span className="plan-sub">{eff.text}</span>}
                </button>
              );
            })() : <span className="plan-frei">frei</span>}
          </div>
        );
      })}
    </div>
  );
}

export function PlanKalender({ plan, diary, auswahl, onPick, gesundheit }: Props) {
  const heute = isoDay();
  const leicht = entlastungsWochen(plan);
  return (
    <div className="plan-kal" role="grid" aria-label="Plan als Kalender">
      <span />
      {WEEKDAY_LABELS.map((l) => <span key={l} className="plan-kal-kopf">{l}</span>)}
      {plan.wochen.map((w) => (
        <KalenderZeile key={w.nr} plan={plan} woche={w.nr} diary={diary} heute={heute} entlastung={leicht.has(w.nr)} auswahl={auswahl} onPick={onPick} gesundheit={gesundheit} />
      ))}
    </div>
  );
}

function KalenderZeile({ plan, woche, diary, heute, entlastung, auswahl, onPick, gesundheit }: { plan: TrainingPlan; woche: number; diary: Diary[]; heute: string; entlastung: boolean; auswahl: Auswahl | null; onPick: (a: Auswahl) => void; gesundheit: Gesundheit }) {
  const w = plan.wochen.find((x) => x.nr === woche)!;
  return (
    <>
      <span className={"plan-kal-woche" + (entlastung ? " leicht" : "")}>W{woche}</span>
      {WEEKDAY_LABELS.map((l, i) => {
        const tag = i + 1;
        const day = einheitTag(plan.start, woche, tag);
        const e = w.einheiten.find((x) => x.tag === tag);
        const ph = phaseVon(day, diary);
        const eff = e ? healthEffect(sportCore(e.sport), day, gesundheit.illness, gesundheit.injuries) : null;
        const cls = "plan-zelle" + (ph ? " plan-zelle-" + ph : "") + (day === heute ? " heute" : "") + (auswahl?.woche === woche && auswahl.tag === tag ? " an" : "") + (eff?.kind === "pause" || eff?.kind === "gesperrt" ? " plan-pause" : "");
        return e ? (
          <button key={tag} type="button" className={cls} onClick={() => onPick({ woche, tag })} aria-label={`${l} ${kurzTag(day)}. ${sportLabel(e.sport)}, ${e.min} Minuten${e.leicht ? ", leicht" : ""}. Öffnen`}>
            <small>{kurzTag(day)}</small>
            <Symbol e={e} klein />
            <Stufen stufe={planStufe(e)} />
          </button>
        ) : (
          <span key={tag} className={cls} role="gridcell"><small>{kurzTag(day)}</small></span>
        );
      })}
    </>
  );
}

// Datum und Zyklusphase der Tage einer Woche, als Hinweis für den Coach
export function tagInfoText(plan: TrainingPlan, woche: number, diary: Diary[]): string {
  if (!diary.length) return "";
  return WEEKDAY_LABELS.map((l, i) => {
    const day = einheitTag(plan.start, woche, i + 1);
    const p = phaseVon(day, diary);
    return `${l} ${day.slice(8, 10)}.${day.slice(5, 7)}. ${p ? PHASE4_LABEL[p] : "ohne Phase"}`;
  }).join(", ");
}
export { phaseVon };
