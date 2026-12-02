"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useDrinks } from "@/lib/useDrinks";
import {
  amountText,
  DRINK_LABEL,
  DRINK_QUICK,
  fmtAmount,
  isLate,
  timeOf,
  type DrinkKind,
} from "@/lib/drinks";

// Getränke eines Tages: Schnelleintrag, Liste mit Uhrzeit zum Löschen, Wasserstand gegen das Tagesziel.
// Heute mit Uhrzeit jetzt, an vergangenen Tagen um 12:00 oder zur gewählten Uhrzeit.
export default function DrinkSection({ day }: { day: string }) {
  const d = useDrinks(day);
  const [time, setTime] = useState("");
  const { rows, goal, error } = d;
  if (!supabase()) return null;
  const add = (kind: DrinkKind, amount: number) => d.add(kind, amount, time);
  const remove = (id: string) => d.remove(id);

  const { totals: t, fluid, pct } = d;
  const late = rows.some(isLate);

  return (
    <section className="card">
      <h2>Getränke</h2>
      <div className="card-row">
        <div className="stack">
          <span className="big-number">{fmtAmount(fluid)} L</span>
          <span className="meta">von {fmtAmount(goal)} L · davon Wasser {fmtAmount(t.wasser)} L</span>
        </div>
        <div className="stack drink-sum">
          <span>Kaffee {fmtAmount(t.kaffee)}</span>
          <span>Tee {fmtAmount(t.tee)}</span>
          <span>Alkohol {fmtAmount(t.alkohol)}</span>
        </div>
      </div>
      <div className="progress" role="img" aria-label={`Flüssigkeit ${pct} Prozent vom Tagesziel`}>
        <span className="drink-fill" style={{ width: pct + "%" }} />
      </div>
      <div className="drink-quick">
        {DRINK_QUICK.map((q) => (
          <button key={q.label} type="button" className="btn btn-soft btn-44" onClick={() => add(q.kind, q.amount)}>
            + {q.label}
          </button>
        ))}
      </div>
      <div className="card-row list-line">
        <label htmlFor={"drink-time-" + day} className="row-label">Uhrzeit (sonst jetzt)</label>
        <input id={"drink-time-" + day} className="input settings-select" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      {rows.length > 0 && (
        <ul className="drink-list">
          {rows.map((r) => (
            <li key={r.id} className="card-row list-line">
              <span>
                {timeOf(r.at)} · {DRINK_LABEL[r.kind]} {amountText(r.kind, Number(r.amount))}
                {isLate(r) && <span className="drink-late"> · nach 14 Uhr</span>}
              </span>
              <button type="button" className="btn btn-soft btn-44" aria-label={`${DRINK_LABEL[r.kind]} um ${timeOf(r.at)} löschen`} onClick={() => remove(r.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {late && <span className="meta drink-late">Koffein nach 14 Uhr ist als Gewohnheit gesetzt.</span>}
      {error && <p className="alert alert-inline">{error}</p>}
    </section>
  );
}
