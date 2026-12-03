"use client";

// Einheit antippen: Blatt mit Warum als Coach-Sprechblase, Schnellantworten und Freitext.
// Der Coach schlägt eine geänderte Woche vor, die Vorschau zeigt alt und neu, gespeichert wird erst nach „Übernehmen“.
import { useEffect, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { supabase } from "@/lib/supabase";
import type { Diary } from "@/lib/insights";
import { WEEKDAY_LABELS } from "@/lib/training";
import { PHASE4_LABEL } from "@/components/zyklus/CycleRing";
import { einheitText, einheitTag, SCHNELLANTWORTEN, sportLabel, unterschiede, wocheAnpassen, type PlanWoche, type TrainingPlan, type Unterschied } from "@/lib/trainingsplan";
import { phaseVon, tagInfoText, type Auswahl } from "@/components/training/PlanDarstellung";

const kurz = (day: string) => `${Number(day.slice(8, 10))}.${Number(day.slice(5, 7))}.`;

export function Vorschau({ plan, woche, diffs }: { plan: TrainingPlan; woche: number; diffs: Unterschied[] }) {
  if (!diffs.length) return <p className="plan-sub">Keine Änderung nötig.</p>;
  return (
    <div className="plan-vorschau">
      {diffs.map((d) => (
        <p key={d.tag}>
          {d.vorher && <span className="plan-alt-text">{WEEKDAY_LABELS[d.tag - 1]} {kurz(einheitTag(plan.start, woche, d.tag))} {einheitText(d.vorher)}</span>}
          {d.vorher && d.nachher && <span> → </span>}
          {d.nachher ? <b className="plan-neu-text">{WEEKDAY_LABELS[d.tag - 1]} {kurz(einheitTag(plan.start, woche, d.tag))} {einheitText(d.nachher)}</b> : <b className="plan-neu-text"> entfällt</b>}
        </p>
      ))}
    </div>
  );
}

type Props = { plan: TrainingPlan; diary: Diary[]; auswahl: Auswahl | null; coachAn: boolean; onClose: () => void; onUebernehmen: (neu: PlanWoche) => Promise<void> };

export default function PlanBlatt({ plan, diary, auswahl, coachAn, onClose, onUebernehmen }: Props) {
  const [text, setText] = useState("");
  const [gesagt, setGesagt] = useState("");
  const [ergebnis, setErgebnis] = useState<{ woche: PlanWoche; satz: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  useEffect(() => {
    setText("");
    setGesagt("");
    setErgebnis(null);
    setFehler("");
  }, [auswahl?.woche, auswahl?.tag]);

  const woche = auswahl ? plan.wochen.find((w) => w.nr === auswahl.woche) : undefined;
  const e = woche?.einheiten.find((x) => x.tag === auswahl?.tag);
  const day = auswahl ? einheitTag(plan.start, auswahl.woche, auswahl.tag) : "";
  const ph = day ? phaseVon(day, diary) : null;

  const frage = async (wunsch: string) => {
    const sb = supabase();
    if (!sb || !woche || !auswahl || !wunsch.trim() || busy) return;
    setBusy(true);
    setFehler("");
    setGesagt(wunsch);
    setErgebnis(null);
    try {
      const praefix = `Es geht um die Einheit am ${WEEKDAY_LABELS[auswahl.tag - 1]} ${kurz(day)} (${e ? sportLabel(e.sport) + " " + e.min + " Min" : ""}). `;
      setErgebnis(await wocheAnpassen(sb, plan, woche.nr, praefix + wunsch, tagInfoText(plan, woche.nr, diary)));
      setText("");
    } catch (err) {
      setFehler(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  const auslassen = () => {
    if (!woche || !auswahl) return;
    setGesagt("Diese Einheit auslassen.");
    setErgebnis({ woche: { ...woche, einheiten: woche.einheiten.filter((x) => x.tag !== auswahl.tag) }, satz: "Dann bleibt der Tag frei." });
  };
  const uebernehmen = async () => {
    if (!ergebnis) return;
    setBusy(true);
    try {
      await onUebernehmen(ergebnis.woche);
      onClose();
    } catch (err) {
      setFehler(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const diffs = ergebnis && woche ? unterschiede(woche, ergebnis.woche) : [];
  return (
    <EditSheet title={e ? sportLabel(e.sport) : "Einheit"} open={!!auswahl && !!e} onClose={onClose} instant error={fehler}>
      {e && auswahl && (
        <>
          <div className="card-row">
            <span className="plan-sub">{WEEKDAY_LABELS[auswahl.tag - 1]} {kurz(day)} · {e.min} Min{e.leicht ? " · leicht" : ""}</span>
            {ph && <span className={"chip plan-key-" + ph}>{PHASE4_LABEL[ph]}</span>}
          </div>
          {e.warum && <div className="plan-coach"><span className="plan-coach-kopf" aria-hidden="true"><Icon name="puls" size={16} /></span><p>{e.warum}</p></div>}
          {coachAn && (
            <>
              <div className="chips" role="group" aria-label="Mit dem Coach anpassen">
                {SCHNELLANTWORTEN.map((s) => <button key={s.key} type="button" className="chip chip-muted plan-schnell" disabled={busy} onClick={() => frage(s.text)}>{s.label}</button>)}
                <button type="button" className="chip chip-muted plan-schnell" disabled={busy} onClick={auslassen}>Auslassen</button>
              </div>
              <div className="plan-frei-eingabe">
                <input className="input" value={text} maxLength={300} onChange={(ev) => setText(ev.target.value)} onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); frage(text); } }} placeholder="Dem Coach schreiben" aria-label="Dem Coach schreiben" />
                <button type="button" className="btn btn-dark" disabled={busy || !text.trim()} onClick={() => frage(text)}>Senden</button>
              </div>
            </>
          )}
          {busy && <p className="plan-sub" role="status">Der Coach plant …</p>}
          {gesagt && <p className="plan-ich">{gesagt}</p>}
          {ergebnis && (
            <>
              {ergebnis.satz && <div className="plan-coach"><span className="plan-coach-kopf" aria-hidden="true"><Icon name="puls" size={16} /></span><p>{ergebnis.satz}</p></div>}
              <Vorschau plan={plan} woche={auswahl.woche} diffs={diffs} />
              <div className="stack">
                {diffs.length > 0 && <button type="button" className="btn btn-primary" disabled={busy} onClick={uebernehmen}>Änderung übernehmen</button>}
                <button type="button" className="btn btn-soft" disabled={busy} onClick={() => { setErgebnis(null); setGesagt(""); }}>Verwerfen</button>
              </div>
            </>
          )}
        </>
      )}
    </EditSheet>
  );
}
