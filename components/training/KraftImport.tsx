"use client";

import Link from "next/link";
import { useState } from "react";
import PageHead from "@/components/PageHead";
import Icon from "@/components/ui/Icon";
import { supabase } from "@/lib/supabase";
import { alsVorlage, planAusBildern, type ImportPlan } from "@/lib/kraftImport";
import { fmtKg } from "@/lib/kraft";
import { KATALOG } from "@/lib/uebungenKatalog";

// Plan aus Screenshots: Bilder wählen, Coach liest, du prüfst und korrigierst, erst dann wird gespeichert.
export default function KraftImport() {
  const [files, setFiles] = useState<File[]>([]);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  const [fertig, setFertig] = useState<number | null>(null);

  const lesen = async () => {
    setBusy(true);
    setFehler("");
    try {
      setPlan(await planAusBildern(files));
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  };

  const aendern = (t: number, u: number, patch: Partial<ImportPlan["tage"][number]["uebungen"][number]>) =>
    setPlan((p) => p && { ...p, tage: p.tage.map((x, i) => (i !== t ? x : { ...x, uebungen: x.uebungen.map((y, j) => (j !== u ? y : { ...y, ...patch, unsicher: false })) })) });
  const entfernen = (t: number, u: number) =>
    setPlan((p) => p && { ...p, tage: p.tage.map((x, i) => (i !== t ? x : { ...x, uebungen: x.uebungen.filter((_, j) => j !== u) })).filter((x) => x.uebungen.length) });
  const num = (v: string) => parseFloat(v.replace(",", ".")) || 0;

  const speichern = async () => {
    const sb = supabase();
    if (!sb || !plan) return;
    setBusy(true);
    setFehler("");
    const rows = plan.tage.map((t) => ({ name: t.name, items: alsVorlage(t) }));
    const { error } = await sb.from("workout_templates").insert(rows);
    if (error) {
      setFehler(error.message.includes("workout_templates") ? "Die Tabellen für das Krafttraining fehlen noch (Migration 20261208090000)." : "Speichern fehlgeschlagen: " + error.message);
      setBusy(false);
      return;
    }
    // Übungen in die Bibliothek aufnehmen (vorhandene bleiben)
    const namen = Array.from(new Set(plan.tage.flatMap((t) => t.uebungen.map((u) => u.name))));
    const { data: da } = await sb.from("exercises").select("name");
    const da2 = new Set(((da ?? []) as { name: string }[]).map((x) => x.name.toLowerCase()));
    const imKatalog = new Set(KATALOG.map((k) => k.name.toLowerCase()));
    const neu = namen.filter((n) => !da2.has(n.toLowerCase()) && !imKatalog.has(n.toLowerCase()));
    if (neu.length) await sb.from("exercises").insert(neu.map((name) => ({ name, equipment: "kettlebell" })));
    setFertig(rows.length);
    setBusy(false);
  };

  return (
    <>
      <Link href="/training/kraft" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Krafttraining</Link>
      <PageHead title="Plan übernehmen" tone="training" kalender="training" />
      {fehler && <p className="alert" role="alert">{fehler}</p>}

      {fertig !== null ? (
        <section className="card">
          <h2>{fertig === 1 ? "1 Vorlage angelegt" : `${fertig} Vorlagen angelegt`}</h2>
          <Link href="/training/kraft" className="btn btn-dark">Zum Krafttraining</Link>
        </section>
      ) : !plan ? (
        <section className="card">
          <h2>Screenshots auswählen</h2>
          <input type="file" accept="image/*" multiple className="input" aria-label="Screenshots auswählen" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 4))} />
          {files.length > 0 && <span className="meta">{files.length} {files.length === 1 ? "Bild" : "Bilder"} gewählt (höchstens 4)</span>}
          <button type="button" className="btn btn-dark" disabled={!files.length || busy} onClick={lesen}>{busy ? "Wird gelesen …" : "Plan lesen"}</button>
        </section>
      ) : (
        <>
          <section className="card">
            <div className="card-row">
              <h2>{plan.name}</h2>
              <span className="meta">{plan.tage.length} {plan.tage.length === 1 ? "Tag" : "Tage"}</span>
            </div>
          </section>
          {plan.tage.map((t, ti) => (
            <section key={ti} className="card">
              <input className="input" aria-label="Name des Tages" value={t.name} onChange={(e) => setPlan({ ...plan, tage: plan.tage.map((x, i) => (i === ti ? { ...x, name: e.target.value } : x)) })} />
              {t.uebungen.map((u, ui) => (
                <div key={ui} className="stack list-line">
                  <div className="card-row">
                    <input className="input" aria-label="Übung" value={u.name} onChange={(e) => aendern(ti, ui, { name: e.target.value })} />
                    {u.unsicher && <span className="chip chip-warn">prüfen</span>}
                  </div>
                  <div className="kraft-import-zeile">
                    <label className="meta">Sätze<input className="input" inputMode="numeric" value={u.saetze} onChange={(e) => aendern(ti, ui, { saetze: Math.max(1, Math.round(num(e.target.value))) })} /></label>
                    <label className="meta">Wdh.<input className="input" inputMode="numeric" value={u.wdh} onChange={(e) => aendern(ti, ui, { wdh: Math.max(1, Math.round(num(e.target.value))) })} /></label>
                    <label className="meta">kg<input className="input" inputMode="decimal" defaultValue={fmtKg(u.kg)} onBlur={(e) => aendern(ti, ui, { kg: num(e.target.value) })} /></label>
                    <button type="button" className="pill pill-sm" aria-pressed={u.paar} onClick={() => aendern(ti, ui, { paar: !u.paar })}>Paar</button>
                    <button type="button" className="btn btn-link" onClick={() => entfernen(ti, ui)}>Entfernen</button>
                  </div>
                </div>
              ))}
            </section>
          ))}
          <div className="footer-links left">
            <button type="button" className="btn btn-dark" disabled={busy || !plan.tage.length} onClick={speichern}>{busy ? "Wird gespeichert …" : "Als Vorlagen speichern"}</button>
            <button type="button" className="btn btn-link" onClick={() => setPlan(null)}>Neu lesen</button>
          </div>
        </>
      )}
    </>
  );
}
