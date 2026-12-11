"use client";

import { useEffect, useState } from "react";
import PageHead from "@/components/PageHead";
import DrinkGlass from "@/components/getraenke/DrinkGlass";
import DrinkQuick from "@/components/getraenke/DrinkQuick";
import { supabase } from "@/lib/supabase";
import { loadSettings } from "@/lib/training";
import { useToday } from "@/lib/refresh";
import { shiftDay } from "@/lib/dates";
import EditSheet from "@/components/ui/EditSheet";
import { amountText, DEFAULT_KOFFEIN, DEFAULT_WATER_GOAL, DRINK_LABEL, factorsFrom, fluidOf, fmtAmount, isLate, koffeinFrom, koffeinMg, KOFFEIN_GRENZE, quickKeys, timeOf, totals, type DrinkKind, type DrinkRow } from "@/lib/drinks";
import { DRINK_EVENT, useDrinks } from "@/lib/useDrinks";

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

// Getränke: Glas mit Tagesstand, Schnelltasten, Wochenleiste, Verlauf des Tages mit Löschen und Rückgängig
export default function GetraenkeView() {
  const today = useToday();
  const d = useDrinks(today);
  const [week, setWeek] = useState<{ day: string; fluid: number }[]>([]);
  const [log, setLog] = useState<DrinkRow[]>([]);
  const [koffein, setKoffein] = useState(DEFAULT_KOFFEIN);
  const [pick, setPick] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id: string; kind: DrinkKind; amount: number; time: string } | null>(null);
  const [base, setBase] = useState(DEFAULT_WATER_GOAL);
  const [removed, setRemoved] = useState<DrinkRow | null>(null);

  useEffect(() => {
    const run = async () => {
      const sb = supabase();
      if (!sb) return;
      const from = shiftDay(today, -29);
      const [s, r] = await Promise.all([loadSettings(sb), sb.from("drink_log").select("id, at, day, kind, amount, source").gte("day", from).lte("day", today)]);
      const f = factorsFrom(s);
      setBase(typeof s.waterGoal === "number" && s.waterGoal > 0 && s.waterGoal <= 10 ? s.waterGoal : DEFAULT_WATER_GOAL);
      const all = (r.data ?? []) as DrinkRow[];
      setLog(all);
      setKoffein(koffeinFrom(s));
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

  const mg = koffeinMg(d.totals, koffein);
  const showKoffein = d.totals.kaffee + d.totals.tee >= 2 || late;
  const avg7 = last7.length ? last7.reduce((a, w) => a + w.fluid, 0) / last7.length : 0;
  const pickRows = pick ? log.filter((r) => r.day === pick) : [];
  const pickT = totals(pickRows);
  const pickFluid = week.find((w) => w.day === pick)?.fluid ?? 0;
  const parts = [d.goalParts.training > 0 ? `Trainingstag +${fmtAmount(d.goalParts.training)} L` : "", d.goalParts.heat > 0 ? `Hitze +${fmtAmount(d.goalParts.heat)} L` : ""].filter(Boolean);
  const unit = (k: DrinkKind) => (k === "wasser" ? 0.05 : 1);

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
        {parts.length > 0 && <span className="meta">{parts.join(" · ")}</span>}
        <span className="meta">{rest > 0 ? `Noch ${fmtAmount(rest)} L · davon Wasser ${fmtAmount(d.totals.wasser)} L` : `Ziel erreicht · davon Wasser ${fmtAmount(d.totals.wasser)} L`}</span>
      </section>
      <DrinkQuick drinks={d} keys={quickKeys(log)} />
      {showKoffein && (
        <section className="card">
          <div className="card-row">
            <h2>Koffein</h2>
            <span className="meta">ca. {mg} mg</span>
          </div>
          <div className="drink-bar" role="img" aria-label={`Koffein ca. ${mg} Milligramm von ${KOFFEIN_GRENZE}`}>
            <i className={mg > KOFFEIN_GRENZE || late ? "drink-bar-warn" : ""} style={{ width: `${Math.min(100, (mg / KOFFEIN_GRENZE) * 100)}%` }} />
          </div>
          <span className={"meta" + (late ? " drink-late" : "")}>
            {[d.totals.kaffee > 0 ? `${amountText("kaffee", d.totals.kaffee).replace(" Tasse", " Kaffee").replace(" Tassen", " Kaffee")}` : "", d.totals.tee > 0 ? `${fmtAmount(d.totals.tee)} Tee` : ""].filter(Boolean).join(", ")}
            {late ? " · nach 14 Uhr" : new Date().getHours() < 14 ? " · nächster Kaffee besser vor 14 Uhr" : ""}
          </span>
        </section>
      )}
      {last7.length > 0 && (
        <section className="card">
          <div className="drink-week">
            {last7.map((w) => {
              const p = Math.min(1, w.fluid / base);
              return (
                <button key={w.day} type="button" className="drink-week-day" aria-pressed={pick === w.day} aria-label={`${WD[new Date(w.day + "T12:00:00").getDay()]}: ${fmtAmount(w.fluid)} Liter`} onClick={() => setPick(w.day)}>
                  <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true">
                    <circle cx="18" cy="18" r="14" className="drink-ring-track" />
                    <circle cx="18" cy="18" r="14" className="drink-ring" strokeDasharray={`${p * 88} 88`} transform="rotate(-90 18 18)" />
                  </svg>
                  <span>{WD[new Date(w.day + "T12:00:00").getDay()]}</span>
                </button>
              );
            })}
          </div>
          <span className="meta">Schnitt 7 Tage: {fmtAmount(avg7)} L</span>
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
                <button type="button" className="drink-row-btn" aria-label={`${DRINK_LABEL[r.kind]} um ${timeOf(r.at)} ändern`} onClick={() => setEdit({ id: r.id, kind: r.kind, amount: Number(r.amount), time: timeOf(r.at) })}>
                  {timeOf(r.at)} · {DRINK_LABEL[r.kind]} {amountText(r.kind, Number(r.amount))}
                  {isLate(r) && <span className="drink-late"> · nach 14 Uhr</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {late && <span className="meta drink-late">Koffein nach 14 Uhr ist als Gewohnheit gesetzt.</span>}
        {d.error && <p className="alert alert-inline">{d.error}</p>}
      </section>
      <EditSheet title="Eintrag ändern" open={!!edit} onClose={() => setEdit(null)} onSave={async () => { if (edit) { await d.update(edit.id, edit.kind, edit.amount, edit.time); setEdit(null); } }} onDelete={() => { const r = d.rows.find((x) => x.id === edit?.id); setEdit(null); if (r) remove(r); }} canSave={!!edit && /^\d{2}:\d{2}$/.test(edit.time)}>
        {edit && (
          <>
            <div className="pills wrap">
              {(["wasser", "kaffee", "tee", "alkohol"] as DrinkKind[]).map((k) => (
                <button key={k} type="button" className="pill pill-sm" aria-pressed={edit.kind === k} onClick={() => setEdit({ ...edit, kind: k, amount: k === edit.kind ? edit.amount : k === "wasser" ? 0.25 : 1 })}>
                  {DRINK_LABEL[k]}
                </button>
              ))}
            </div>
            <div className="weight-entry">
              <button type="button" className="weight-step" aria-label="Weniger" onClick={() => setEdit({ ...edit, amount: Math.max(unit(edit.kind), Math.round((edit.amount - unit(edit.kind)) * 100) / 100) })}>−</button>
              <div className="weight-value">
                <span className="big-number">{edit.kind === "wasser" ? fmtAmount(Math.round(edit.amount * 1000)) : fmtAmount(edit.amount)}</span>
                <span className="meta">{edit.kind === "wasser" ? "ml" : edit.kind === "alkohol" ? "Gläser" : "Tassen"}</span>
              </div>
              <button type="button" className="weight-step" aria-label="Mehr" onClick={() => setEdit({ ...edit, amount: Math.round((edit.amount + unit(edit.kind)) * 100) / 100 })}>+</button>
            </div>
            <label className="drink-time">
              <span className="meta">Uhrzeit</span>
              <input type="time" value={edit.time} onChange={(e) => setEdit({ ...edit, time: e.target.value })} />
            </label>
          </>
        )}
      </EditSheet>
      <EditSheet title={pick ? `${WD[new Date(pick + "T12:00:00").getDay()]}, ${new Date(pick + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })}` : ""} open={!!pick} onClose={() => setPick(null)} instant>
        <div className="drink-day">
          <span className="big-number">{fmtAmount(pickFluid)} <span className="unit">von {fmtAmount(base)} L</span></span>
          {pickRows.length === 0 ? (
            <p className="meta">Nichts eingetragen.</p>
          ) : (
            (["wasser", "kaffee", "tee", "alkohol"] as DrinkKind[]).filter((k) => pickT[k] > 0).map((k) => (
              <div key={k} className="card-row list-line"><span>{DRINK_LABEL[k]}</span><span className="meta">{amountText(k, pickT[k])}</span></div>
            ))
          )}
        </div>
      </EditSheet>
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
