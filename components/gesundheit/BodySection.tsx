"use client";

import Rad from "@/components/ui/Rad";
import DayPick from "@/components/ui/DayPick";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl from "@/components/ui/ChipWahl";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { loadPeriodDays } from "@/lib/garminZyklus";
import { daysAgo, isoDay, shortDate } from "@/lib/dates";
import FitnessAgeCard from "@/components/gesundheit/FitnessAgeCard";

type Row = { day: string; weight_kg: number | null; waist_cm: number | null };
type Mode = "gewicht" | "umfang" | "beide" | "aus";

const MODES: [Mode, string][] = [
  ["gewicht", "Gewicht"],
  ["umfang", "Bauchumfang"],
  ["beide", "Beides"],
  ["aus", "Aus"],
];
const LOAD_DAYS = 365; // 1 Jahr
const SPANS: [number, string][] = [
  [28, "4 Wochen"],
  [90, "3 Monate"],
  [365, "1 Jahr"],
];

// Körperwerte nur als Trend: kein Zielgewicht, keine Abnehm-Funktion
export default function BodySection() {
  const [mode, setMode] = useState<Mode>("gewicht");
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [rows, setRows] = useState<Row[]>([]);
  const [periodDays, setPeriodDays] = useState<Set<string>>(new Set());
  const [geladen, setGeladen] = useState(false);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const from = isoDay(daysAgo(LOAD_DAYS - 1));
    const [s, b, d] = await Promise.all([
      sb.from("settings").select("data").maybeSingle(),
      sb.from("body_measurements").select("day, weight_kg, waist_cm").gte("day", from).order("day"),
      loadPeriodDays(sb, from),
    ]);
    if (b.error) setError("Körperwerte konnten nicht geladen werden: " + b.error.message);
    const data = ((s.data as { data?: Record<string, unknown> } | null)?.data ?? {}) as Record<string, unknown>;
    setSettings(data);
    if (typeof data.body === "string") setMode(data.body as Mode);
    setRows(((b.data ?? []) as Row[]).map((r) => ({ ...r, weight_kg: r.weight_kg === null ? null : Number(r.weight_kg), waist_cm: r.waist_cm === null ? null : Number(r.waist_cm) })));
    setPeriodDays(d);
    setGeladen(true);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sb = supabase();
  if (!sb) return null;

  const saveSettings = async (next: Record<string, unknown>) => {
    setSettings(next);
    const { error: e } = await sb.from("settings").upsert({ data: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (e) setError("Einstellung konnte nicht gespeichert werden: " + e.message);
  };

  const changeMode = async (m: Mode) => {
    setMode(m);
    await saveSettings({ ...settings, body: m });
  };

  // Fitness-Alter braucht den Bauchumfang: Karte dafür einblenden und hinscrollen
  const showWaist = async () => {
    if (mode === "gewicht") await changeMode("beide");
    else if (mode === "aus") await changeMode("umfang");
    setTimeout(() => document.getElementById("bauchumfang")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  return (
    <>
      {error && <p className="alert" role="alert">{error}</p>}
      <ChipWahl label="Körperwert" optionen={MODES.map(([k, l]) => ({ key: k, label: l }))} gewaehlt={[mode]} onChange={(g) => g[0] && changeMode(g[0] as Mode)} />

      <FitnessAgeCard settings={settings} version={version} onShowWaist={showWaist} />

      {mode === "aus" && (
        <section className="card">
          <p>Körperwerte sind ausgeschaltet. Du kannst sie oben jederzeit wieder einschalten.</p>
        </section>
      )}
      {(mode === "gewicht" || mode === "beide") && (
        <TrendCard field="weight_kg" label="Gewicht" unit="kg" step={0.1} digits={1} rows={rows} geladen={geladen} periodDays={periodDays} onSaved={load} onError={setError} />
      )}
      {(mode === "umfang" || mode === "beide") && (
        <TrendCard field="waist_cm" label="Bauchumfang" unit="cm" step={0.5} digits={1} rows={rows} geladen={geladen} periodDays={periodDays} onSaved={load} onError={setError} />
      )}
    </>
  );
}

function TrendCard(props: {
  field: "weight_kg" | "waist_cm";
  label: string;
  unit: string;
  step: number;
  digits: number;
  rows: Row[];
  geladen: boolean;
  periodDays: Set<string>;
  onSaved: () => void;
  onError: (s: string) => void;
}) {
  const { field, label, unit, step, digits, rows, geladen, periodDays, onSaved, onError } = props;
  const points = rows.filter((r) => r[field] !== null).map((r) => ({ day: r.day, v: r[field] as number }));
  const last = points[points.length - 1];
  const [span, setSpan] = useState(28);
  const fmtNum = (v: number) => v.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const fmt = (v: number) => fmtNum(v) + " " + unit;

  // Trend als Pfeil ohne Wertung: Mittel der letzten 28 Tage gegen die 28 Tage davor
  const avg = (from: number, to: number) => {
    const sel = points.filter((p) => p.day > isoDay(daysAgo(from)) && p.day <= isoDay(daysAgo(to)));
    return sel.length ? sel.reduce((a, b) => a + b.v, 0) / sel.length : null;
  };
  const now = avg(28, 0);
  const before = avg(56, 28);
  const threshold = field === "weight_kg" ? 0.5 : 1.5;
  const delta = now !== null && before !== null ? now - before : null;
  const arrow = delta === null ? "" : Math.abs(delta) < threshold ? "→" : delta > 0 ? "↗" : "↘";
  const deltaText = delta === null ? "" : Math.abs(delta) < threshold ? "kaum verändert zu den 4 Wochen davor" : `${fmtNum(Math.abs(delta))} ${unit} ${delta > 0 ? "mehr" : "weniger"} als in den 4 Wochen davor`;

  // Diagramm über den gewählten Zeitraum: Einzelpunkte und Schnitt über 7 Tage
  const days = Array.from({ length: span }, (_, i) => isoDay(daysAgo(span - 1 - i)));
  const idx = new Map(days.map((d, i) => [d, i]));
  const shown = points.filter((p) => idx.has(p.day));
  const avg7 = (day: string) => {
    const from = isoDay(daysAgo(7, new Date(day + "T12:00:00")));
    const win = points.filter((q) => q.day <= day && q.day > from);
    return win.reduce((a, b) => a + b.v, 0) / win.length;
  };
  const smooth = shown.map((p) => ({ day: p.day, v: avg7(p.day) }));
  const vals = shown.map((p) => p.v);
  const lo = vals.length ? Math.min(...vals) - step * 4 : 0;
  const hi = vals.length ? Math.max(...vals) + step * 4 : 1;
  const x = (i: number) => (i / (span - 1)) * 100;
  const y = (v: number) => 100 - ((v - lo) / (hi - lo || 1)) * 100;
  const line = smooth.map((p) => `${x(idx.get(p.day) ?? 0).toFixed(2)},${y(p.v).toFixed(2)}`).join(" ");

  // Eintragen und Ändern im Blatt: großer Wert, Schritte, Tag über kleinen Link
  const [sheet, setSheet] = useState<{ day: string; text: string; isNew: boolean; pickDay: boolean } | null>(null);
  const [done, setDone] = useState("");
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(""), 5000);
    return () => clearTimeout(t);
  }, [done]);
  const start = () => {
    const d = isoDay();
    const v = points.find((p) => p.day === d)?.v ?? last?.v ?? (field === "weight_kg" ? 65 : 80);
    setSheet({ day: d, text: fmtNum(v), isNew: true, pickDay: false });
  };
  // Von Heute: Plus beim Gewicht öffnet das Blatt gleich
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || field !== "weight_kg" || !geladen) return;
    if (new URLSearchParams(window.location.search).get("eintragen") === "gewicht") {
      opened.current = true;
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field, geladen]);
  const parsed = sheet ? Number(sheet.text.replace(",", ".")) : NaN;
  const valid = Number.isFinite(parsed) && parsed > 0 && parsed < 500;
  const bump = (dir: number) => {
    if (!sheet) return;
    const base = valid ? parsed : last?.v ?? 65;
    setSheet({ ...sheet, text: fmtNum(Math.round((base + dir * step) * 10) / 10) });
  };
  const saveSheet = async () => {
    const sb = supabase();
    if (!sb || !sheet || !valid) return;
    const v = Math.round(parsed * 10) / 10;
    const prev = [...points].reverse().find((p) => p.day < sheet.day);
    const { error: e } = await sb.from("body_measurements").upsert({ day: sheet.day, [field]: v }, { onConflict: "user_id,day" });
    if (e) return onError("Speichern hat nicht geklappt: " + e.message);
    onError("");
    setSheet(null);
    if (prev) {
      const diff = Math.round((v - prev.v) * 10) / 10;
      setDone(diff === 0 ? `Gleich wie zuletzt (${fmt(prev.v)})` : `${fmtNum(Math.abs(diff))} ${unit} ${diff > 0 ? "mehr" : "weniger"} als zuletzt`);
    } else setDone("Eingetragen");
    onSaved();
  };
  // Wert eines Tages löschen; ist der andere Wert auch leer, verschwindet die Zeile (Rückfrage im Blatt)
  const removeDay = async (d: string) => {
    const sb = supabase();
    if (!sb) return;
    setSheet(null);
    const row = rows.find((r) => r.day === d);
    const other = field === "weight_kg" ? row?.waist_cm : row?.weight_kg;
    const { error: e } = other == null ? await sb.from("body_measurements").delete().eq("day", d) : await sb.from("body_measurements").update({ [field]: null }).eq("day", d);
    if (e) onError("Löschen hat nicht geklappt: " + e.message);
    else onSaved();
  };

  return (
    <section className="card" id={field === "waist_cm" ? "bauchumfang" : undefined}>
      <div className="card-row">
        <div className="stack">
          <span className="meta">{label} · Schnitt 7 Tage</span>
          <span className="big-number">{last ? fmt(avg7(last.day)) : "–"}</span>
        </div>
        <button type="button" className="icon-btn" aria-label={`${label} eintragen`} onClick={start}>＋</button>
      </div>
      {arrow && (
        <p className="meta">
          <span className="weight-arrow" aria-hidden="true">{arrow}</span> {deltaText}
        </p>
      )}
      {points.length > 1 ? (
        <>
          <svg className="chart" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`${label}, ${SPANS.find(([n]) => n === span)?.[1]}`}>
            {days.map((d, i) => (periodDays.has(d) ? <rect key={d} x={x(i) - 50 / span} y={0} width={100 / span} height={100} className="chart-period" /> : null))}
            {shown.map((p) => (
              <circle key={p.day} cx={x(idx.get(p.day) ?? 0)} cy={y(p.v)} r={span > 100 ? 0.9 : 1.3} className="chart-dot" vectorEffect="non-scaling-stroke" />
            ))}
            <polyline points={line} className="chart-line chart-line-neutral" />
          </svg>
          <ChipWahl label="Zeitraum" optionen={SPANS.map(([n, l]) => ({ key: String(n), label: l }))} gewaehlt={[String(span)]} onChange={(g) => g[0] && setSpan(Number(g[0]))} />
        </>
      ) : (
        <p className="meta">Trag in den nächsten Tagen ein paar Werte ein, dann zeichne ich dir hier den Verlauf.</p>
      )}
      {done && <p className="row-strong" role="status">{done}</p>}
      {points.length > 0 && (
        <details className="derive">
          <summary>Einträge ({points.length})</summary>
          {[...points].reverse().slice(0, 20).map((p) => (
            <div key={p.day} className="card-row list-line">
              <span>{shortDate(new Date(p.day + "T12:00:00"))}</span>
              <span className="footer-links">
                <span className="row-strong">{fmt(p.v)}</span>
                <button type="button" className="btn btn-link btn-44" onClick={() => setSheet({ day: p.day, text: fmtNum(p.v), isNew: false, pickDay: false })}>Ändern</button>
              </span>
            </div>
          ))}
        </details>
      )}
      <EditSheet
        title={sheet ? (sheet.isNew ? `${label} eintragen` : `${label} · ${shortDate(new Date(sheet.day + "T12:00:00"))}`) : label}
        open={!!sheet}
        onClose={() => setSheet(null)}
        onSave={saveSheet}
        canSave={valid}
        saveLabel="Eintragen"
        onDelete={sheet && !sheet.isNew ? () => removeDay(sheet.day) : undefined}
        deleteQuestion={sheet ? `${label} vom ${shortDate(new Date(sheet.day + "T12:00:00"))} löschen?` : undefined}
      >
        {sheet && (
          <>
            <div className="weight-entry">
              <button type="button" className="weight-step" aria-label="Weniger" onClick={() => bump(-1)}>−</button>
              <div className="weight-value">
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`${label} in ${unit}`}
                  value={sheet.text}
                  onChange={(e) => setSheet({ ...sheet, text: e.target.value })}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <span className="meta">{unit}</span>
              </div>
              <button type="button" className="weight-step" aria-label="Mehr" onClick={() => bump(1)}>+</button>
            </div>
            <Rad label={label} value={valid ? parsed : last?.v ?? 65} min={field === "weight_kg" ? 30 : 40} max={field === "weight_kg" ? 250 : 200} einheit={unit} onChange={(v) => setSheet({ ...sheet, text: fmtNum(v) })} />
            {last && sheet.isNew && <p className="meta weight-sub">Zuletzt {fmt(last.v)} · {shortDate(new Date(last.day + "T12:00:00"))}</p>}
            {sheet.isNew &&
              (sheet.pickDay ? (
                <DayPick label="Für welchen Tag?" value={sheet.day} onChange={(d) => setSheet({ ...sheet, day: d })} />
              ) : (
                <button type="button" className="btn btn-link btn-44" onClick={() => setSheet({ ...sheet, pickDay: true })}>
                  {sheet.day === isoDay() ? "Heute" : shortDate(new Date(sheet.day + "T12:00:00"))} · anderer Tag
                </button>
              ))}
          </>
        )}
      </EditSheet>
    </section>
  );
}
