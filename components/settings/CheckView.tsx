"use client";

import { useCallback, useEffect, useState } from "react";
import { runChecks, type Item } from "@/lib/garminCheck";
import { Group } from "@/components/SettingsView";

// Status von Garmin-Funktion, Schlüssel, letztem Abruf und Coach
export default function CheckView() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    setBusy(true);
    setItems(await runChecks());
    setBusy(false);
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  return (
    <>
      <Group title="Status">
        {!items.length && <p className="settings-note">Prüft …</p>}
        {items.map((i) => (
          <div key={i.label} className="settings-row">
            <span className="stack">
              <span className="row-label">{i.label}</span>
              <span className="meta">{i.note}</span>
            </span>
            <span className="check-status" data-state={i.state}>
              {i.status}
            </span>
          </div>
        ))}
      </Group>
      <button type="button" className="btn btn-soft" disabled={busy} onClick={check}>
        {busy ? "Prüft …" : "Erneut prüfen"}
      </button>
    </>
  );
}
