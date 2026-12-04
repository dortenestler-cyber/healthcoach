"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { loadSettings, saveSettings } from "@/lib/training";
import PageHead from "@/components/PageHead";
import { Group } from "@/components/SettingsView";

export default function ProfilView() {
  const [year, setYear] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    loadSettings(sb).then((s) => {
      if (typeof s.birthYear === "number") setYear(s.birthYear);
      setLoaded(true);
    });
  }, []);

  const save = async (v: number) => {
    setYear(v);
    const sb = supabase();
    if (!sb) return;
    const s = await loadSettings(sb);
    const { error: e } = await saveSettings(sb, { ...s, birthYear: v });
    setError(e ? "Speichern hat nicht geklappt: " + e.message : "");
  };

  const shown = year ?? new Date().getFullYear() - 40;
  return (
    <>
      <Link href="/einstellungen" className="back-link">‹ Einstellungen</Link>
      <PageHead title="Profil" gear={false} />
      <Group title="Du">
        <div className="settings-row">
          <span className="row-label">Geburtsjahr</span>
          <div className="stepper">
            <button type="button" aria-label="Früher" disabled={!loaded} onClick={() => save(shown - 1)}>−</button>
            <span>{year ?? "–"}</span>
            <button type="button" aria-label="Später" disabled={!loaded} onClick={() => save(shown + 1)}>+</button>
          </div>
        </div>
        {error && <p className="settings-note" role="alert">{error}</p>}
      </Group>
    </>
  );
}
