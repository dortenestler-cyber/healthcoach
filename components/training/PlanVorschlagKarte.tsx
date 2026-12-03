"use client";

// Automatischer Coach-Vorschlag zum Plan: Karte oben auf dem Plan, einzeilig auf Heute.
// Erscheint nur bei echter Abweichung (Vorprüfung in lib/planVorschlag.ts), höchstens einmal am Tag.
import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { supabase } from "@/lib/supabase";
import type { Data } from "@/lib/insights";
import { WEEKDAY_LABELS } from "@/lib/training";
import { diffsVon, usePlanVorschlag, vorschlagAblehnen, vorschlagAnnehmen } from "@/lib/planVorschlag";
import { einheitText, sportLabel } from "@/lib/trainingsplan";
import { Vorschau } from "@/components/training/PlanBlatt";

export default function PlanVorschlagKarte({ data, kompakt, onAngenommen, onAnders }: { data: Data | null; kompakt?: boolean; onAngenommen?: () => void; onAnders?: (woche: number, tag: number) => void }) {
  const { v, plan, setV } = usePlanVorschlag(data);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  if (!v || !plan || (v.status !== "offen" && v.status !== "regel")) return null;
  const diffs = v.status === "offen" ? diffsVon(plan, v) : [];
  const erste = diffs[0];

  if (kompakt) {
    const zeile = erste
      ? `${WEEKDAY_LABELS[erste.tag - 1]} ${erste.vorher ? sportLabel(erste.vorher.sport) : ""}${erste.nachher ? ` → ${einheitText(erste.nachher)}` : " entfällt"}?`
      : v.satz;
    return (
      <Link href="/training/plan" className="agenda-part card-row plan-vorschlag-zeile">
        <span className="stack">
          <span className="eyebrow">Coach</span>
          <span className="row-label">{zeile}</span>
        </span>
        <Icon name="weiter" size={16} />
      </Link>
    );
  }

  const annehmen = async () => {
    const sb = supabase();
    if (!sb || busy) return;
    setBusy(true);
    const f = await vorschlagAnnehmen(sb, v);
    setBusy(false);
    if (f) return setFehler(f);
    setV({ ...v, status: "angenommen" });
    onAngenommen?.();
  };
  const ablehnen = async () => {
    const sb = supabase();
    if (sb) await vorschlagAblehnen(sb, v);
    setV({ ...v, status: "abgelehnt" });
  };
  return (
    <section className="card plan-pruefen" aria-label="Coach-Vorschlag">
      <div className="card-row">
        <span className="eyebrow">Coach · {v.grund}</span>
        {v.status === "offen" && <span className="chip chip-warn">Vorschlag</span>}
      </div>
      {v.satz && <div className="plan-coach"><span className="plan-coach-kopf" aria-hidden="true"><Icon name="puls" size={16} /></span><p>{v.satz}</p></div>}
      {v.status === "offen" && <Vorschau plan={plan} woche={v.woche!.nr} diffs={diffs} />}
      {fehler && <p className="alert alert-inline" role="alert">{fehler}</p>}
      <div className="stack">
        {v.status === "offen" && <button type="button" className="btn btn-primary" disabled={busy} onClick={annehmen}>Übernehmen</button>}
        <button type="button" className="btn btn-soft" disabled={busy} onClick={ablehnen}>{v.status === "offen" ? "Nicht jetzt" : "Ausblenden"}</button>
        {v.status === "offen" && erste && onAnders && <button type="button" className="btn-link" onClick={() => onAnders(v.woche!.nr, erste.tag)}>Anders …</button>}
      </div>
    </section>
  );
}
