"use client";

// Pausieren: eine Woche, zwei Wochen, bis zu einem Datum oder ohne Ende. Alte Einnahmen bleiben immer erhalten.
import { useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl from "@/components/ui/ChipWahl";
import { isoDay, shiftDay } from "@/lib/dates";

// until = Datum, ab dem das Mittel wieder aktiv ist; null = bis du es wieder aufnimmst
export default function PauseSheet({ name, onSave, onClose }: { name: string; onSave: (until: string | null) => void; onClose: () => void }) {
  const today = isoDay();
  const [wahl, setWahl] = useState("1w");
  const [datum, setDatum] = useState(shiftDay(today, 7));
  const [msg, setMsg] = useState("");
  const submit = () => {
    if (wahl === "offen") return onSave(null);
    const until = wahl === "1w" ? shiftDay(today, 7) : wahl === "2w" ? shiftDay(today, 14) : datum;
    if (until <= today) return setMsg("Das Datum muss nach heute liegen.");
    onSave(until);
  };
  return (
    <EditSheet title={`${name} pausieren`} open onClose={onClose} onSave={submit} saveLabel="Pausieren" error={msg}>
      <ChipWahl
        label="Bis"
        optionen={[{ key: "1w", label: "1 Woche" }, { key: "2w", label: "2 Wochen" }, { key: "datum", label: "Datum" }, { key: "offen", label: "Offen" }]}
        gewaehlt={[wahl]}
        onChange={(g) => g[0] && setWahl(g[0])}
      />
      {wahl === "datum" && (
        <label className="field">
          <span className="label">Wieder aktiv ab</span>
          <input className="input" type="date" value={datum} min={shiftDay(today, 1)} onChange={(e) => setDatum(e.target.value)} />
        </label>
      )}
    </EditSheet>
  );
}
