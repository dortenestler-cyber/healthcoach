"use client";

import { useEffect, useState } from "react";
import PageHead from "@/components/PageHead";
import DrinkGlass from "@/components/getraenke/DrinkGlass";
import DrinkQuick from "@/components/getraenke/DrinkQuick";
import { supabase } from "@/lib/supabase";
import { loadSettings } from "@/lib/training";
import { useToday } from "@/lib/refresh";
import { shiftDay } from "@/lib/dates";
import { amountText, DEFAULT_WATER_GOAL, DRINK_LABEL, factorsFrom, fluidOf, fmtAmount, isLate, timeOf, totals, type DrinkRow } from "@/lib/drinks";
import { DRINK_EVENT, useDrinks } from "@/lib/useDrinks";

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

// Getränke: Glas mit Tagesstand, Schnelltasten, Wochenleiste, Verlauf des Tages mit Löschen und Rückgängig
export default function GetraenkeView() {
  const today = useToday();
  const d = useDrinks(today);
  const [week, setWeek] = useState<{ day: string; fluid: number }[]>([]);
  const [base, setBase] = useState(DEFAULT_WATER_GOAL);
  const [removed, setRemoved] = useState<DrinkRow | null>(null);

  useEffect(() => {
    const run = async () => {
      const sb = supabase();
      if (!sb) return;
      const from = shiftDay(today, -29);
      const [s, r] = await Promise.all([loadSettings(sb), sb.from("drink_log").select("day, kind, amount").gte("day", from).lte("day", today)]);
      const f = factorsFrom(s);
      setBase(typeof s.waterGoal === "number" && s.waterGoal > 0 && s.waterGoal <= 10 ? s.waterGoal : DEFAULT_WATER_GOAL);
      const all = (r.data ?? []) as DrinkRow[];
      setWeek(Array.from({ length: 30 }, (_, i) => shiftDay(today, i - 29)).map((day) => ({ day, fluid: fluidOf(totals(all.filter((x) => x.day === day)), f) })));
    };
    run();
    window.addEventListener(DRINK_EVENT, run);
    return () => window.removeEventListener(DRINK_EVENT, run);
  }, [today]);

  // Serie: Tage in Folge am Ziel, heute zählt nur, wenn es schon erreicht ist
  let streak = 0;
  for (let i = week.length - 1; i >= 0; i--) {
    if (week[i].fluid >= base) streak++;
    else if (i === week.length - 1) continue;
    else break;
  }
  const last7 = week.slice(-7);
  const late = d.rows.some(isLate);
  const rest = Math.max(0, Math.round((d.goal - d.fluid) * 100) / 100);

  const remove = async (r: DrinkRow) => {
    await d.remove(r.id);
    setRemoved(r);
    setTimeout(() => setRemoved((x) => (x?.id === r.id ? null : x)), 6000);
  };

  return (
    <>
      <PageHead title="Getränke" tone="heute" />
      <section className="card drink-hero">
        <DrinkGlass pct={d.pct} />
        <span className="big-number">
          {fmtAmount(d.fluid)} <span className="unit">von {fmtAmount(d.goal)} L</span>
        </span>
        <span className="meta">{rest > 0 ? `Noch ${fmtAmount(rest)} L · davon Wasser ${fmtAmount(d.totals.wasser)} L` : `Ziel erreicht · davon Wasser ${fmtAmount(d.totals.wasser)} L`}</span>
      </section>
      <DrinkQuick drinks={d} />
      {last7.length > 0 && (
        <section className="card">
          <div className="drink-week">
            {last7.map((w) => {
              const p = Math.min(1, w.fluid / base);
              return (
                <div key={w.day} className="drink-week-day" aria-label={`${WD[new Date(w.day + "T12:00:00").getDay()]}: ${fmtAmount(w.fluid)} Liter`}>
                  <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true">
                    <circle cx="18" cy="18" r="14" className="drink-ring-track" />
                    <circle cx="18" cy="18" r="14" className="drink-ring" strokeDasharray={`${p * 88} 88`} transform="rotate(-90 18 18)" />
                  </svg>
                  <span>{WD[new Date(w.day + "T12:00:00").getDay()]}</span>
                </div>
              );
            })}
          </div>
          {streak >= 2 && <p className="row-strong">{streak} Tage in Folge am Ziel</p>}
        </section>
      )}
      <section className="card">
        <h2>Heute</h2>
        {d.rows.length === 0 ? (
          <p className="meta">Noch nichts eingetragen.</p>
        ) : (
          <ul className="drink-list">
            {[...d.rows].reverse().map((r) => (
              <li key={r.id} className="card-row list-line">
                <span>
                  {timeOf(r.at)} · {DRINK_LABEL[r.kind]} {amountText(r.kind, Number(r.amount))}
                  {isLate(r) && <span className="drink-late"> · nach 14 Uhr</span>}
                </span>
                <button type="button" className="btn btn-soft btn-44" aria-label={`${DRINK_LABEL[r.kind]} um ${timeOf(r.at)} löschen`} onClick={() => remove(r)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        {late && <span className="meta drink-late">Koffein nach 14 Uhr ist als Gewohnheit gesetzt.</span>}
        {d.error && <p className="alert alert-inline">{d.error}</p>}
      </section>
      {removed && (
        <div className="toast" role="status">
          <span>Eintrag gelöscht</span>
          <button
            type="button"
            className="toast-action"
            onClick={() => {
              d.restore(removed);
              setRemoved(null);
            }}
          >
            Rückgängig
          </button>
        </div>
      )}
    </>
  );
}
