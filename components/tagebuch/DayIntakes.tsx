"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { notPaused, type Intake, type Medication } from "@/lib/health";
import { addAsNeeded, shortName } from "@/lib/intakes";
import IntakeChecklist from "@/components/IntakeChecklist";
import { ErfassenZeile } from "@/components/ui/Erfassen";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { groupsFor } from "@/lib/intakes";

// Einnahmen eines beliebigen Tages (Paket F: Zeile mit Stand, Blatt mit der Liste): regelmäßige abhaken (einzeln, Gruppe, alles), Bedarfs-Einnahmen zählen
export default function DayIntakes({ day }: { day: string }) {
  const [meds, setMeds] = useState<Medication[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [m, t] = await Promise.all([
      sb.from("medications").select("*").eq("active", true).order("created_at"),
      sb.from("medication_intakes").select("id, medication_id, at, as_needed, slot, day").eq("day", day),
    ]);
    if (m.error || t.error) {
      setError("Einnahmen konnten nicht geladen werden: " + (m.error ?? t.error)?.message);
      return;
    }
    setMeds(notPaused((m.data ?? []) as Medication[], day));
    setIntakes((t.data ?? []) as Intake[]);
  }, [day]);

  useEffect(() => {
    load();
  }, [load]);

  const sb = supabase();
  if (!sb || !meds.length) return null;
  const needed = meds.filter((m) => m.as_needed);

  const removeLast = async (m: Medication) => {
    const last = intakes.filter((i) => i.medication_id === m.id && i.as_needed).sort((a, b) => b.at.localeCompare(a.at))[0];
    if (!last) return;
    const { error: e } = await sb.from("medication_intakes").delete().eq("id", last.id);
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    load();
  };

  const all = groupsFor(meds, intakes, day).flatMap((g) => g.items);
  const done = all.filter((x) => x.done).length;
  const bedarf = intakes.filter((x) => x.as_needed).length;
  const text = all.length ? (done === all.length ? "Alles genommen" : `${done} von ${all.length} genommen`) : "Nichts geplant";
  return (
    <>
      <ErfassenZeile icon="tablette" ton="medikament" titel="Medikamente" text={[text, bedarf ? `${bedarf}× bei Bedarf` : ""].filter(Boolean).join(" · ")} rechts={all.length && done === all.length ? "erledigt" : "weiter"} onClick={() => setOpen(true)} />
      <EditSheet title="Medikamente und Supplements" open={open} onClose={() => setOpen(false)} instant error={error}>
        <IntakeChecklist day={day} meds={meds} intakes={intakes} onChanged={load} onError={setError} />
        {needed.map((m) => {
          const n = intakes.filter((i) => i.medication_id === m.id && i.as_needed).length;
          return (
            <div key={m.id} className="card-row list-line">
              <div className="stack">
                <span className="row-label">{shortName(m.name)} bei Bedarf</span>
                <span className="meta">{n} an diesem Tag</span>
              </div>
              <div className="counter">
                <button type="button" className="schritt-knopf" disabled={!n} aria-label="Einen Hub entfernen" onClick={() => removeLast(m)}><Icon name="minus" /></button>
                <button type="button" className="schritt-knopf" aria-label="Einen Hub eintragen" onClick={async () => { const e = await addAsNeeded(sb, day, m); setError(e ? "Das hat nicht geklappt: " + e : ""); load(); }}><Icon name="plus" /></button>
              </div>
            </div>
          );
        })}
      </EditSheet>
    </>
  );
}
