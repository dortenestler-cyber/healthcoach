"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PageHead from "@/components/PageHead";
import { Group } from "@/components/SettingsView";
import { supabase } from "@/lib/supabase";
import { loadSettings, saveSettings } from "@/lib/training";
import { DEFAULT_HITZE, DEFAULT_KOFFEIN, hitzeFrom, koffeinFrom, type Hitze, type Koffein, DEFAULT_FACTORS, DEFAULT_WATER_GOAL, DEFAULT_WATER_GOAL_TRAINING, factorsFrom, fmtAmount, type DrinkFactors } from "@/lib/drinks";

// Wasser & Getränke: Wasserziel in Litern: normal und an Trainingstagen (settings.data.waterGoal, waterGoalTraining)
export default function WaterGoalRows() {
  const [goal, setGoal] = useState(DEFAULT_WATER_GOAL);
  const [goalTr, setGoalTr] = useState(DEFAULT_WATER_GOAL_TRAINING);
  const [factors, setFactors] = useState<DrinkFactors>(DEFAULT_FACTORS);
  const [hitze, setHitze] = useState<Hitze>(DEFAULT_HITZE);
  const [koffein, setKoffein] = useState<Koffein>(DEFAULT_KOFFEIN);
  const [error, setError] = useState("");

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    loadSettings(sb).then((s) => {
      if (typeof s.waterGoal === "number") setGoal(s.waterGoal);
      if (typeof s.waterGoalTraining === "number") setGoalTr(s.waterGoalTraining);
      setFactors(factorsFrom(s));
      setHitze(hitzeFrom(s));
      setKoffein(koffeinFrom(s));
    });
  }, []);

  const save = async (key: "waterGoal" | "waterGoalTraining", value: number) => {
    const v = Math.max(0.5, Math.min(6, Math.round(value * 4) / 4));
    if (key === "waterGoal") setGoal(v);
    else setGoalTr(v);
    const sb = supabase();
    if (!sb) return;
    const s = await loadSettings(sb);
    const { error: e } = await saveSettings(sb, { ...s, [key]: v });
    setError(e ? "Speichern hat nicht geklappt: " + e.message : "");
  };

  // Anrechnung in Prozent, 10er-Schritte
  const saveFactor = async (key: keyof DrinkFactors, value: number) => {
    const v = Math.max(0, Math.min(1, Math.round(value * 10) / 10));
    const next = { ...factors, [key]: v };
    setFactors(next);
    const sb = supabase();
    if (!sb) return;
    const s = await loadSettings(sb);
    const { error: e } = await saveSettings(sb, { ...s, drinkFactors: next });
    setError(e ? "Speichern hat nicht geklappt: " + e.message : "");
  };
  const factorLine = (label: string, key: keyof DrinkFactors) => (
    <div className="settings-row">
      <span className="row-label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label={label + " senken"} onClick={() => saveFactor(key, factors[key] - 0.1)}>−</button>
        <span>{Math.round(factors[key] * 100)} %</span>
        <button type="button" aria-label={label + " erhöhen"} onClick={() => saveFactor(key, factors[key] + 0.1)}>+</button>
      </div>
    </div>
  );

  const saveExtra = async (key: "hitze" | "koffein", value: Hitze | Koffein) => {
    if (key === "hitze") setHitze(value as Hitze);
    else setKoffein(value as Koffein);
    const sb = supabase();
    if (!sb) return;
    const s = await loadSettings(sb);
    const { error: e } = await saveSettings(sb, { ...s, [key]: value });
    setError(e ? "Speichern hat nicht geklappt: " + e.message : "");
  };
  const stepRow = (label: string, text: string, dec: () => void, inc: () => void) => (
    <div className="settings-row">
      <span className="row-label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label={label + " senken"} onClick={dec}>−</button>
        <span>{text}</span>
        <button type="button" aria-label={label + " erhöhen"} onClick={inc}>+</button>
      </div>
    </div>
  );

  const line = (label: string, key: "waterGoal" | "waterGoalTraining", value: number) => (
    <div className="settings-row">
      <span className="row-label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label={label + " senken"} onClick={() => save(key, value - 0.25)}>−</button>
        <span>{fmtAmount(value)} L</span>
        <button type="button" aria-label={label + " erhöhen"} onClick={() => save(key, value + 0.25)}>+</button>
      </div>
    </div>
  );

  return (
    <>
      <Link href="/einstellungen" className="back-link">‹ Einstellungen</Link>
      <PageHead title="Wasser & Getränke" gear={false} />
      <Group title="Ziel">
        {line("Wasserziel", "waterGoal", goal)}
        {line("An Trainingstagen", "waterGoalTraining", goalTr)}
        <div className="settings-row">
          <span className="row-label">Bei Hitze erhöhen</span>
          <button type="button" className="pill pill-sm" aria-pressed={hitze.an} onClick={() => saveExtra("hitze", { ...hitze, an: !hitze.an })}>{hitze.an ? "An" : "Aus"}</button>
        </div>
        {hitze.an && stepRow("Hitze ab", `${hitze.ab} °C`, () => saveExtra("hitze", { ...hitze, ab: Math.max(15, hitze.ab - 1) }), () => saveExtra("hitze", { ...hitze, ab: Math.min(40, hitze.ab + 1) }))}
        {hitze.an && stepRow("Zuschlag bei Hitze", `+${fmtAmount(hitze.plus)} L`, () => saveExtra("hitze", { ...hitze, plus: Math.max(0, Math.round((hitze.plus - 0.1) * 10) / 10) }), () => saveExtra("hitze", { ...hitze, plus: Math.min(2, Math.round((hitze.plus + 0.1) * 10) / 10) }))}
      </Group>
      <Group title="Koffein">
        {stepRow("Kaffee je Tasse", `${koffein.kaffee} mg`, () => saveExtra("koffein", { ...koffein, kaffee: Math.max(0, koffein.kaffee - 10) }), () => saveExtra("koffein", { ...koffein, kaffee: Math.min(300, koffein.kaffee + 10) }))}
        {stepRow("Tee je Tasse", `${koffein.tee} mg`, () => saveExtra("koffein", { ...koffein, tee: Math.max(0, koffein.tee - 5) }), () => saveExtra("koffein", { ...koffein, tee: Math.min(300, koffein.tee + 5) }))}
      </Group>
      <details className="settings-fold">
        <summary className="settings-row">
          <span className="row-label">Anrechnung auf das Ziel</span>
          <span className="meta settings-value">Kaffee {Math.round(factors.kaffee * 100)} % · Tee {Math.round(factors.tee * 100)} %</span>
          <span className="settings-chevron" aria-hidden="true">⌄</span>
        </summary>
        <div className="card settings-card">
          {factorLine("Kaffee", "kaffee")}
          {factorLine("Tee", "tee")}
          {factorLine("Alkohol", "alkohol")}
        </div>
        <p className="settings-note">Eine Tasse oder ein Glas sind 0,2 L. Die Prozentwerte sind Schätzungen ohne Quelle.</p>
      </details>
      {error && <p className="settings-note" role="status">{error}</p>}
    </>
  );
}
