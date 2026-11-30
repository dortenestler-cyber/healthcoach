"use client";

import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { applyRemoteFeatures, getFeatures, persistFeatures, type Feature } from "@/lib/prefs";
import { DEFAULT_WATER_GOAL } from "@/lib/drinks";
import { Toggle } from "@/components/SettingsView";

type State = "laden" | "einrichten" | "fertig";

// Erster Start: kurze Einrichtung (Geburtsjahr, Bereiche, Getränkeziel), alles überspringbar.
// Wer schon Einstellungen hat (Geburtsjahr, Funktionen, Wasserziel), sieht sie nie.
// Die Auswahl der Funktionen liegt im Konto (settings.data.features) und gilt auf jedem Gerät.
export default function SetupGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>("laden");

  useEffect(() => {
    const sb = supabase();
    if (!sb) {
      setState("fertig");
      return;
    }
    sb.from("settings")
      .select("data")
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) return setState("fertig"); // offline oder Fehler: nichts erzwingen
        const s = ((data as { data?: Record<string, unknown> } | null)?.data ?? {}) as Record<string, unknown>;
        if (s.features && typeof s.features === "object") applyRemoteFeatures(s.features as Record<string, boolean>);
        else if (data) void persistFeatures(); // bestehendes Konto: lokale Auswahl ins Konto übernehmen
        const known = s.setupDone === true || typeof s.birthYear === "number" || typeof s.waterGoal === "number" || !!s.features;
        setState(known ? "fertig" : "einrichten");
      });
  }, []);

  if (state === "laden") return <p className="hint">Lädt …</p>;
  if (state === "einrichten") return <SetupFlow onDone={() => setState("fertig")} />;
  return <>{children}</>;
}

const STEPS = 3;
const GROUPS: { label: string; keys: Feature[] }[] = [
  { label: "Zyklus", keys: ["zyklus"] },
  { label: "Hitzewallungen", keys: ["perimenopause"] },
  { label: "Medikamente", keys: ["medikamente"] },
  { label: "Krankheit und Verletzung", keys: ["krankheit", "verletzung"] },
  { label: "Wadenkrämpfe", keys: ["muskeln"] },
  { label: "Kettlebell", keys: ["kettlebell"] },
  { label: "Bouldern", keys: ["bouldern"] },
  { label: "Karate", keys: ["karate"] },
];

function SetupFlow({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [year, setYear] = useState<number | null>(null);
  const [feat, setFeat] = useState(getFeatures);
  const [goal, setGoal] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const shownYear = year ?? new Date().getFullYear() - 40;
  const shownGoal = goal ?? DEFAULT_WATER_GOAL;
  const on = (keys: Feature[]) => keys.every((k) => feat[k]);
  const toggle = (keys: Feature[]) => {
    const next = !on(keys);
    setFeat({ ...feat, ...Object.fromEntries(keys.map((k) => [k, next])) });
  };

  // Speichert alles, was angegeben wurde. Übersprungenes bleibt auf dem Startwert.
  const finish = async (skipAll: boolean) => {
    setBusy(true);
    setError("");
    try {
      if (!skipAll) applyRemoteFeatures(feat);
      await persistFeatures({
        setupDone: true,
        ...(!skipAll && year !== null ? { birthYear: year } : {}),
        ...(!skipAll && goal !== null ? { waterGoal: goal } : {}),
      });
      onDone();
    } catch {
      setError("Speichern hat nicht geklappt. Versuch es noch einmal.");
      setBusy(false);
    }
  };

  const next = () => (step + 1 >= STEPS ? finish(false) : setStep(step + 1));

  return (
    <div className="login">
      <img src="/icons/icon.svg" alt="" width={72} height={72} className="login-icon" />
      <h1 className="page-title">{["Über dich", "Was soll die App zeigen?", "Getränkeziel"][step]}</h1>
      <span className="page-sub">Schritt {step + 1} von {STEPS}</span>
      <section className="card login-card">
        {step === 0 && (
          <div className="card-row list-line">
            <span className="row-label">Geburtsjahr</span>
            <div className="stepper">
              <button type="button" aria-label="Früher" onClick={() => setYear(shownYear - 1)}>−</button>
              <span>{year === null ? "–" : year}</span>
              <button type="button" aria-label="Später" onClick={() => setYear(shownYear + 1)}>+</button>
            </div>
          </div>
        )}
        {step === 1 &&
          GROUPS.map((g) => <Toggle key={g.label} label={g.label} on={on(g.keys)} onChange={() => toggle(g.keys)} />)}
        {step === 2 && (
          <div className="card-row list-line">
            <span className="row-label">Wasser pro Tag</span>
            <div className="stepper">
              <button type="button" aria-label="Weniger" onClick={() => setGoal(Math.max(0.5, shownGoal - 0.25))}>−</button>
              <span>{shownGoal.toLocaleString("de-DE")} L</span>
              <button type="button" aria-label="Mehr" onClick={() => setGoal(Math.min(6, shownGoal + 0.25))}>+</button>
            </div>
          </div>
        )}
        <button type="button" className="btn btn-primary" disabled={busy} onClick={next}>
          {step + 1 >= STEPS ? "Fertig" : "Weiter"}
        </button>
        <button type="button" className="btn btn-link" disabled={busy} onClick={() => (step + 1 >= STEPS ? finish(false) : setStep(step + 1))}>
          Später
        </button>
        {step === 0 && (
          <button type="button" className="btn btn-link" disabled={busy} onClick={() => finish(true)}>
            Alles überspringen
          </button>
        )}
      </section>
      {error && <p className="login-msg" role="alert">{error}</p>}
    </div>
  );
}
