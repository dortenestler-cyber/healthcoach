"use client";

// Blatt zum Anlegen und Ändern eines Mittels (Einstellungen › Medikamente & Supplements).
// Name, Art, Wann, Uhrzeiten, Wochentage, Menge. Die Menge trägt die Nutzerin selbst ein, die App schlägt keine Dosis vor.
import { useState, type ReactNode } from "react";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl from "@/components/ui/ChipWahl";
import { normTime, WEEKDAYS, type Medication } from "@/lib/health";

export type MedFields = Omit<Medication, "id" | "active" | "paused_until">;

export function guessNotesKey(name: string): string | null {
  const n = name.toLowerCase();
  if (n.includes("bufori")) return "bufori";
  if (n.includes("omega")) return "omega3";
  if (n.includes("magnes")) return "magnesium";
  if (n.includes("vitamin d") || n.includes("vit. d") || n.includes("vitamin-d")) return "vitd";
  return null;
}

export default function MedSheet({ med, onSave, onClose, onDelete, extra }: { extra?: ReactNode; med: Medication | null; onSave: (m: MedFields) => void; onClose: () => void; onDelete?: () => void }) {
  const [name, setName] = useState(med?.name ?? "");
  const [kind, setKind] = useState<"medikament" | "supplement">(med?.kind ?? "medikament");
  const [regular, setRegular] = useState(med?.regular ?? true);
  const [asNeeded, setAsNeeded] = useState(med?.as_needed ?? false);
  const [times, setTimes] = useState<string[]>(med ? med.times : ["08:00"]);
  const [neu, setNeu] = useState("");
  const [days, setDays] = useState<number[]>(med?.weekdays ?? []);
  const [amount, setAmount] = useState(med?.amount ?? "");
  const [msg, setMsg] = useState("");

  const addTime = () => {
    const t = normTime(neu);
    if (!t) return setMsg("Uhrzeit bitte so: 07:30");
    setMsg("");
    setTimes([...new Set([...times, t])].sort());
    setNeu("");
  };
  const submit = () => {
    if (!name.trim()) return setMsg("Bitte einen Namen eintragen.");
    if (!regular && !asNeeded) return setMsg("Bitte regelmäßig, bei Bedarf oder beides wählen.");
    onSave({
      name: name.trim(),
      kind,
      regular,
      as_needed: asNeeded,
      times: regular ? times : [],
      weekdays: regular && days.length < 7 ? [...days].sort() : [],
      amount: amount.trim() || null,
      notes_key: guessNotesKey(name) ?? med?.notes_key ?? null,
    });
  };
  const id = med?.id ?? "neu";
  return (
    <EditSheet
      title={med ? "Mittel ändern" : "Neues Mittel"}
      open
      onClose={onClose}
      onSave={submit}
      saveLabel={med ? "Speichern" : "Hinzufügen"}
      onDelete={onDelete}
      deleteQuestion={`„${med?.name ?? ""}“ löschen? Alle Einnahmen dazu werden mit gelöscht.`}
      error={msg}
    >
      <label className="field">
        <span className="label">Name</span>
        <input id={"n" + id} className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <ChipWahl label="Art" optionen={[{ key: "medikament", label: "Medikament" }, { key: "supplement", label: "Supplement" }]} gewaehlt={[kind]} onChange={(g) => g[0] && setKind(g[0] as typeof kind)} />
      <ChipWahl label="Wann" mehrfach optionen={[{ key: "regelmaessig", label: "Regelmäßig" }, { key: "bedarf", label: "Bei Bedarf" }]} gewaehlt={[...(regular ? ["regelmaessig"] : []), ...(asNeeded ? ["bedarf"] : [])]} onChange={(g) => { setRegular(g.includes("regelmaessig")); setAsNeeded(g.includes("bedarf")); }} />
      {regular && (
        <>
          <ChipWahl label="Uhrzeiten (Tipp entfernt)" mehrfach optionen={times.map((t) => ({ key: t, label: t + " ✕" }))} gewaehlt={[]} onChange={(g) => setTimes(times.filter((t) => !g.includes(t)))} />
          <div className="field">
            <span className="label">Uhrzeit hinzufügen</span>
            <div className="row-flex">
              <input id={"t" + id} className="input" type="time" value={neu} onChange={(e) => setNeu(e.target.value)} />
              <button type="button" className="btn btn-link" onClick={addTime}>+ Zeit</button>
            </div>
          </div>
          <ChipWahl
            label="Wochentage (keine Auswahl = täglich)"
            mehrfach
            optionen={WEEKDAYS.map((w, i) => ({ key: String(i + 1), label: w }))}
            gewaehlt={days.map(String)}
            onChange={(g) => setDays(g.map(Number))}
          />
        </>
      )}
      <label className="field">
        <span className="label">Menge (wie verordnet, freiwillig)</span>
        <input id={"a" + id} className="input" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="z. B. 1 Hub" />
      </label>
      {extra}
    </EditSheet>
  );
}
