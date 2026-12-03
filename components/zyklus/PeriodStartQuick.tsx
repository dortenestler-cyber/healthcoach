"use client";

import { useState } from "react";
import ChipWahl from "@/components/ui/ChipWahl";
import { speichereBlutung, STRENGTH } from "@/components/zyklus/PeriodBackfill";
import { daysAgo, isoDay } from "@/lib/dates";

const TAGE = [
  { key: "heute", label: "Heute" },
  { key: "gestern", label: "Gestern" },
  { key: "anders", label: "Anderer Tag" },
];

// Periode fällig: Start direkt loggen (Tag und Stärke, ein Tipp speichert). Gleiche Speicherung wie „Periode eintragen“.
export default function PeriodStartQuick({ today, onChanged }: { today: string; onChanged: () => void }) {
  const [tag, setTag] = useState("heute");
  const [datum, setDatum] = useState("");
  const [staerke, setStaerke] = useState(3);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const start = tag === "heute" ? today : tag === "gestern" ? isoDay(daysAgo(1)) : datum;

  const speichern = async () => {
    if (!start || start > today) {
      setMsg("Bitte einen Tag bis heute wählen.");
      return;
    }
    setBusy(true);
    const e = await speichereBlutung([start], staerke);
    setBusy(false);
    if (e) setMsg("Das hat nicht geklappt: " + e);
    else onChanged();
  };

  return (
    <div className="erf-quick">
      <ChipWahl label="Tag" optionen={TAGE} gewaehlt={[tag]} onChange={(g) => g[0] && setTag(g[0])} />
      {tag === "anders" && <input type="date" className="input" aria-label="Erster Tag" max={today} value={datum} onChange={(e) => setDatum(e.target.value)} />}
      <ChipWahl label="Stärke" optionen={STRENGTH.map(([v, l]) => ({ key: String(v), label: l }))} gewaehlt={[String(staerke)]} onChange={(g) => g[0] && setStaerke(Number(g[0]))} />
      <button type="button" className="btn btn-dark btn-44" disabled={busy || !start} onClick={speichern}>
        Periode hat begonnen
      </button>
      {msg && <span className="meta" role="status">{msg}</span>}
      <button type="button" className="btn btn-link btn-44" onClick={() => { location.hash = "perioden"; }}>Vergangene Perioden nachtragen</button>
    </div>
  );
}
