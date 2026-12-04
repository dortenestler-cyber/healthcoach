"use client";

import { useEffect, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import { supabase } from "@/lib/supabase";
import { ANSTRENGUNG, SATZ_TYPEN, fmtKg, type SatzTyp, type Workout, type WSet } from "@/lib/kraft";

// Beendete Einheit nachträglich bearbeiten: Gewicht, Wiederholungen, Satztyp, Satz löschen, Anstrengung, Notiz.
// Jede Änderung speichert sofort. Garmin-Verknüpfung bleibt, Volumen und Muskelbelastung rechnen sich neu.
export default function Nachbearbeiten({ workout, saetze, onClose, onGeaendert }: { workout: Workout | null; saetze: WSet[]; onClose: () => void; onGeaendert: () => void }) {
  const sb = supabase();
  const [liste, setListe] = useState<WSet[]>([]);
  const [effort, setEffort] = useState<number | null>(null);
  const [notiz, setNotiz] = useState("");
  const [fehler, setFehler] = useState("");
  useEffect(() => {
    if (!workout) return;
    setListe(saetze.filter((s) => s.workout_id === workout.id).sort((a, b) => a.pos - b.pos || a.set_no - b.set_no));
    setEffort(workout.effort);
    setNotiz(workout.note ?? "");
    setFehler("");
  }, [workout, saetze]);
  if (!workout || !sb) return null;

  const zahl = (t: string) => { const n = parseFloat(t.replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
  const aendern = async (s: WSet, patch: Partial<WSet>) => {
    setListe((l) => l.map((x) => (x.id === s.id ? { ...x, ...patch } : x)));
    const { error } = await sb.from("workout_sets").update(patch).eq("id", s.id);
    if (error) setFehler(error.message.includes("set_type") ? "Satztypen gehen erst nach der Migration 20261212090000." : "Speichern fehlgeschlagen: " + error.message);
    else onGeaendert();
  };
  const loeschen = async (s: WSet) => {
    setListe((l) => l.filter((x) => x.id !== s.id));
    const { error } = await sb.from("workout_sets").delete().eq("id", s.id);
    if (error) setFehler("Löschen fehlgeschlagen: " + error.message);
    onGeaendert();
  };
  const einheit = async (patch: { effort?: number | null; note?: string | null }) => {
    const { error } = await sb.from("workouts").update(patch).eq("id", workout.id);
    if (error) setFehler("Speichern fehlgeschlagen: " + error.message);
    else onGeaendert();
  };
  const naechster = (t: SatzTyp): SatzTyp => SATZ_TYPEN[(SATZ_TYPEN.findIndex((x) => x.key === t) + 1) % SATZ_TYPEN.length].key;
  const namen = Array.from(new Set(liste.map((s) => s.exercise)));

  return (
    <EditSheet title="Einheit bearbeiten" open={!!workout} onClose={onClose} instant error={fehler}>
      {namen.map((n) => {
        const sets = liste.filter((s) => s.exercise === n);
        return (
          <div key={n} className="stack">
            <span className="row-strong">{n}</span>
            {sets.map((s, i) => {
              const typ = s.set_type ?? "normal";
              return (
                <div key={s.id} className="kraft-satz kraft-nach">
                  <button type="button" className="kraft-typ" data-typ={typ} aria-label={`Satz ${i + 1}: Satztyp wechseln`} onClick={() => aendern(s, { set_type: naechster(typ) })}>{SATZ_TYPEN.find((t) => t.key === typ)?.kurz || i + 1}</button>
                  <input className="input" inputMode="decimal" defaultValue={fmtKg(Number(s.weight_kg))} aria-label={`Gewicht Satz ${i + 1}`} onBlur={(e) => { const v = zahl(e.target.value); if (v !== null && v !== Number(s.weight_kg)) void aendern(s, { weight_kg: v }); }} />
                  <input className="input" inputMode="numeric" defaultValue={s.reps} aria-label={`Wiederholungen Satz ${i + 1}`} onBlur={(e) => { const v = zahl(e.target.value); if (v !== null && Math.round(v) !== s.reps) void aendern(s, { reps: Math.round(v) }); }} />
                  <button type="button" className="btn btn-link" aria-label={`Satz ${i + 1} löschen`} onClick={() => loeschen(s)}>Löschen</button>
                </div>
              );
            })}
          </div>
        );
      })}
      <span className="eyebrow">Anstrengung</span>
      <div className="kraft-skala" role="radiogroup" aria-label="Anstrengung von 1 bis 10">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={effort === n} className="pill" onClick={() => { setEffort(n); void einheit({ effort: n }); }}>{n}</button>
        ))}
      </div>
      <span className="meta">{effort ? ANSTRENGUNG[effort] : ""}</span>
      <textarea className="input" rows={2} value={notiz} onChange={(e) => setNotiz(e.target.value)} onBlur={() => einheit({ note: notiz.trim() || null })} aria-label="Notiz zur Einheit" />
    </EditSheet>
  );
}
