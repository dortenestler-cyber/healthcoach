"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { meldeEintrag } from "@/lib/coachEintrag";
import { atFor } from "@/lib/intakes";
import { loadSettings } from "@/lib/training";
import { useWetter } from "@/lib/wetter";
import { DEFAULT_FACTORS, DEFAULT_HITZE, hitzeFrom, DEFAULT_WATER_GOAL, DEFAULT_WATER_GOAL_TRAINING, factorsFrom, fluidOf, totals, type DrinkKind, type DrinkRow } from "@/lib/drinks";

// Getränke eines Tages: laden, eintragen, löschen. Ziel an Trainingstagen höher.
// Nach jeder Änderung meldet DRINK_EVENT, dass sich der Tagesstand am Reiter ändern kann.
export const DRINK_EVENT = "hc-getraenke";

export function useDrinks(day: string) {
  const [rows, setRows] = useState<DrinkRow[]>([]);
    const [factors, setFactors] = useState(DEFAULT_FACTORS);
  const [plus, setPlus] = useState({ training: 0, base: DEFAULT_WATER_GOAL });
  const [hitze, setHitze] = useState(DEFAULT_HITZE);
  const wetter = useWetter();
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data, error: e } = await sb.from("drink_log").select("id, at, day, kind, amount, source").eq("day", day).order("at");
    setError(e ? "Getränke konnten nicht geladen werden: " + e.message : "");
    setRows((data ?? []) as DrinkRow[]);
  }, [day]);

  useEffect(() => {
    load();
    const sb = supabase();
    if (!sb) return;
    Promise.all([
      loadSettings(sb),
      sb.from("planned_sessions").select("sport", { count: "exact", head: true }).eq("day", day).neq("status", "ausgelassen"),
      sb.from("garmin_activities").select("activity_id", { count: "exact", head: true }).gte("start_local", day + "T00:00:00").lt("start_local", day + "T23:59:59"),
    ]).then(([s, plan, acts]) => {
      const num = (v: unknown, d: number) => (typeof v === "number" && v > 0 && v <= 10 ? v : d);
      const training = (plan.count ?? 0) > 0 || (acts.count ?? 0) > 0;
      setFactors(factorsFrom(s));
      const base = num(s.waterGoal, DEFAULT_WATER_GOAL);
      setHitze(hitzeFrom(s));
      setPlus({ base, training: training ? Math.max(0, Math.round((num(s.waterGoalTraining, DEFAULT_WATER_GOAL_TRAINING) - base) * 100) / 100) : 0 });
    });
  }, [day, load]);

  const changed = () => {
    window.dispatchEvent(new Event(DRINK_EVENT));
    return load();
  };

  // Gibt die Id des neuen Eintrags zurück (für Rückgängig)
  const add = async (kind: DrinkKind, amount: number, time?: string): Promise<string | null> => {
    const sb = supabase();
    if (!sb) return null;
    const at = time && /^\d{2}:\d{2}$/.test(time) ? atFor(day, time) : atFor(day, null);
    const { data, error: e } = await sb.from("drink_log").insert({ at, day, kind, amount, source: "app" }).select("id").single();
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    await changed();
    // Alkohol und Kaffee nach 14 Uhr: der Coach prüft, ob es dazu ein eigenes Muster gibt
    if (!e && kind === "alkohol") meldeEintrag("alkohol", day);
    if (!e && kind === "kaffee" && Number((time ?? clockNow()).slice(0, 2)) >= 14) meldeEintrag("koffein_nach_14", day);
    return (data as { id: string } | null)?.id ?? null;
  };
  const remove = async (id: string) => {
    const sb = supabase();
    if (!sb) return;
    const { error: e } = await sb.from("drink_log").delete().eq("id", id);
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    await changed();
  };
  const restore = async (r: DrinkRow) => {
    const sb = supabase();
    if (!sb) return;
    const { error: e } = await sb.from("drink_log").insert({ at: r.at, day: r.day, kind: r.kind, amount: r.amount, source: r.source });
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    await changed();
  };

  const update = async (id: string, kind: DrinkKind, amount: number, time: string) => {
    const sb = supabase();
    if (!sb) return;
    const { error: e } = await sb.from("drink_log").update({ kind, amount, at: new Date(`${day}T${time}:00`).toISOString() }).eq("id", id);
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    await changed();
  };

  // Ziel: Grundziel, Zuschlag an Trainingstagen, Zuschlag bei Hitze (nur heute, nur mit Wetter)
  const isToday = day === new Date().toLocaleDateString("sv-SE");
  const heat = hitze.an && isToday && wetter && wetter.temp >= hitze.ab ? hitze.plus : 0;
  const goal = Math.round((plus.base + plus.training + heat) * 100) / 100;
  const t = totals(rows);
  const fluid = fluidOf(t, factors);
  return { rows, goal, goalParts: { training: plus.training, heat }, update, factors, error, add, remove, restore, totals: t, fluid, pct: Math.min(100, Math.round((fluid / goal) * 100)) };
}

// Tagesstand für die Zahl am Reiter: nur heute, ohne Ziel
export function useDrinkBadge(): number {
  const [fluid, setFluid] = useState(0);
  useEffect(() => {
    const run = async () => {
      const sb = supabase();
      if (!sb) return;
      const day = new Date().toLocaleDateString("sv-SE");
      const [s, d] = await Promise.all([loadSettings(sb), sb.from("drink_log").select("kind, amount").eq("day", day)]);
      const t = totals(((d.data ?? []) as DrinkRow[]));
      setFluid(fluidOf(t, factorsFrom(s)));
    };
    run();
    window.addEventListener(DRINK_EVENT, run);
    document.addEventListener("visibilitychange", run);
    return () => {
      window.removeEventListener(DRINK_EVENT, run);
      document.removeEventListener("visibilitychange", run);
    };
  }, []);
  return fluid;
}

const clockNow = () => new Date().toTimeString().slice(0, 5);
