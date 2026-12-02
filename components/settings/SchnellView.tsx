"use client";

import { useState } from "react";
import PageHead from "@/components/PageHead";
import { Group, Toggle } from "@/components/SettingsView";
import { AKTIONEN, MAX_AKTIONEN, useSchnellaktionen, type AktionKey } from "@/lib/schnellaktionen";

// Schnellaktionen im ＋-Halbmond wählen: höchstens fünf. „Alles erfassen“ steht immer als letzter Kreis.
export default function SchnellView() {
  const [keys, save] = useSchnellaktionen();
  const [error, setError] = useState("");
  const voll = keys.length >= MAX_AKTIONEN;
  const toggle = async (k: AktionKey) => {
    const next = keys.includes(k) ? keys.filter((x) => x !== k) : [...keys, k];
    const e = await save(next);
    setError(e ? "Das hat nicht geklappt: " + e : "");
  };
  return (
    <>
      <PageHead title="Schnellaktionen" gear={false} />
      {error && <p className="alert" role="alert">{error}</p>}
      <Group title={`Im ＋ · ${keys.length} von ${MAX_AKTIONEN}`}>
        {AKTIONEN.map((a) => (
          <Toggle key={a.key} label={a.label} on={keys.includes(a.key)} disabled={voll && !keys.includes(a.key)} onChange={() => toggle(a.key)} />
        ))}
      </Group>
    </>
  );
}
