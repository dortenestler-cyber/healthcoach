"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { computeTarget, periodStarts, type Data } from "@/lib/insights";
import { PHASES, readinessFrom, type DayRule } from "@/lib/cycle";
import Icon from "@/components/ui/Icon";
import type { RingItem } from "@/components/heute/ringItems";

// Rhythmus-Rosette (Paket D, Pitch Stufe 2 „Lebendig“ mit den Zustandsmarken aus Stufe 3):
// ein Blatt je Zyklustag, Länge und Helligkeit sind die Readiness dieses Tages (mehr ist heller), heute steht oben,
// kommende Tage sind Punkte. Marken: Funke am Eisprung (geschätzt), Amber-Punkt an Symptomtagen, heller Halo am Bestwert,
// rosa Fuß an Blutungstagen, feine Umrisse der zwei Zyklen davor. Bewegung: Aufblühen beim Öffnen, sanfte Welle im Atemtakt, der Kern schlägt im Takt des Ruhepulses.
// Bei „Bewegung reduzieren“ steht alles still, die Marken bleiben. Zahl und Wort stehen immer in der Mitte.
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const de1 = (v: number) => v.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const C = 140;
const RING0 = 37; // innerster Ring
const RING_DR = 6; // Abstand zum Fuß der Blätter
const BLATT = 52; // längstes Blatt
const laenge = (v: number) => 10 + (v / 10) * 42;
const pol = (deg: number, r: number) => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)] as const;
const farbe = (v: number) => (v < 3 ? "var(--recovery-1)" : v < 5 ? "var(--recovery-2)" : v < 6.5 ? "var(--recovery-3)" : v < 8.5 ? "var(--recovery-4)" : "var(--recovery-5)");

type Tag = { n: number; iso: string; art: "vorbei" | "heute" | "kommt"; wert: number | null; blut: boolean; symptom: boolean };

export default function Rosette({ day, data, rule, ringe = [], weiter }: { day: string; data: Data; rule: DayRule; ringe?: RingItem[]; weiter?: { href: string; label: string } }) {
  const c = rule.cycle;
  const ring = ringe.find((it) => it.key === "energie"); // Auf der Rosette steht nur der Energie-Ring, die übrigen Werte als Kacheln darunter
  const R0 = ring ? RING0 + RING_DR + 3 : 44; // Fuß der Blätter, davor liegt der dünne Ring
  const O = R0 + BLATT + 18; // Halbmaß der Zeichnung
  const m = C - O;
  const [wahl, setWahl] = useState<number | null>(null);
  const L = Math.max(21, Math.min(45, c.length), c.cycleDay ?? 0);

  const tage = useMemo<Tag[]>(() => {
    if (c.cycleDay === null) return [];
    return Array.from({ length: L }, (_, k) => {
      const n = k + 1;
      const iso = addDays(day, n - (c.cycleDay as number));
      const art: Tag["art"] = n < c.cycleDay! ? "vorbei" : n === c.cycleDay ? "heute" : "kommt";
      let wert: number | null = null;
      if (art !== "kommt") {
        const t = computeTarget(iso, data);
        const r = readinessFrom(t);
        wert = t.pause || r.missing ? null : r.value;
      }
      const e = data.diary.find((d) => d.day === iso && !d.garminOnly);
      const d2 = data.diary.find((d) => d.day === iso);
      return { n, iso, art, wert, blut: (d2?.bleeding ?? 0) > 0, symptom: !!e && Object.values(e.symptoms ?? {}).some((v) => v > 0) };
    });
  }, [day, data, c.cycleDay, L]);

  // Feine Umrisse der beiden Zyklen davor: Readiness je Zyklustag als Linie an den Blattspitzen (leiser als das aktuelle Muster)
  const umrisse = useMemo(() => {
    if (c.cycleDay === null) return [] as string[];
    const starts = periodStarts(data.diary).filter((x) => x <= addDays(day, -(c.cycleDay as number)));
    const out: string[] = [];
    for (let z = 1; z <= 2 && starts.length - z >= 0; z++) {
      const start = starts[starts.length - z];
      const ende = z === 1 ? addDays(day, -(c.cycleDay as number) + 1) : starts[starts.length - z + 1];
      const lang = Math.round((new Date(ende + "T12:00:00").getTime() - new Date(start + "T12:00:00").getTime()) / 864e5);
      if (lang < 15 || lang > 60) continue;
      const pts: (readonly [number, number])[] = [];
      for (let n = 1; n <= lang; n++) {
        const t = computeTarget(addDays(start, n - 1), data);
        const r = readinessFrom(t);
        if (t.pause || r.missing) continue;
        const a = ((n / lang) * L - (c.cycleDay as number)) * (360 / L);
        pts.push(pol(a, R0 + laenge(r.value)));
      }
      if (pts.length >= 5) out.push("M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L"));
    }
    return out;
  }, [day, data, c.cycleDay, L, R0]);

  if (c.cycleDay === null || !tage.length) return null;
  const werte = tage.filter((t) => t.wert !== null);
  const best = werte.length >= 3 ? werte.reduce((a, b) => ((b.wert as number) > (a.wert as number) ? b : a)) : null;
  const ruhepuls = data.daily.find((r) => r.day === day)?.resting_hr ?? null;
  const takt = ruhepuls && ruhepuls > 35 && ruhepuls < 140 ? 60 / ruhepuls : 1.1;
  const aktiv = tage.find((t) => t.n === (wahl ?? c.cycleDay)) ?? tage[0];
  const warn = rule.level === "warnzeichen";
  const mitte = warn || rule.readiness.missing ? "–" : de1(rule.readiness.value);
  const aura = c.phase === "menstruation" ? "var(--menses-bg)" : c.phase === "luteal-frueh" || c.phase === "luteal-spaet" ? "var(--cycle-bg)" : "var(--recovery-bg)";
  const winkel = (n: number) => ((n - (c.cycleDay as number)) * 360) / L;

  const text = (t: Tag) =>
    [`Zyklustag ${t.n}`, t.art === "kommt" ? "noch offen" : t.wert === null ? "kein Wert" : `Readiness ${de1(t.wert)}`, t.symptom ? "Symptome" : "", t.blut ? "Blutung" : "", c.ovDay === t.n ? "Eisprung (geschätzt)" : "", best?.n === t.n ? "Bestwert" : ""].filter(Boolean).join(" · ");

  return (
    <section className="card rosette-karte" aria-label="Dein Rhythmus">
      {weiter && (
        <>
          <div className="card-row">
            <h2>Dein Rhythmus</h2>
            <Link href={weiter.href} className="settings-link">{weiter.label} <Icon name="weiter" size={14} /></Link>
          </div>
          <span className="meta">Zyklustag {c.cycleDay} von {L}{c.phase ? " · " + PHASES[c.phase].label : ""}</span>
        </>
      )}
      <div className="rosette" style={{ ["--aura" as string]: aura, ["--takt" as string]: takt.toFixed(2) + "s", ["--ursprung" as string]: O + "px" }}>
        <svg viewBox={`${m} ${m} ${2 * O} ${2 * O}`} role="group" aria-label={`Rhythmus-Rosette, ${L} Zyklustage, heute Tag ${c.cycleDay}`}>
          <circle className="rosette-kern" cx={C} cy={C} r="30" fill="none" stroke="var(--recovery-fg)" strokeWidth="1" opacity="0.35" />
          <g fill="none" transform={`rotate(-90 ${C} ${C})`} aria-hidden="true">
            {[ring].filter((it): it is RingItem => !!it).map((it) => {
              const rr = RING0;
              const u = 2 * Math.PI * rr;
              const v = Math.max(0, Math.min(1, it.value));
              const bogen = (len: number) => ({ strokeDasharray: `${len * u} ${u}` });
              return (
                <g key={it.key} className={"rosette-ring cb-" + it.tone}>
                  <circle cx={C} cy={C} r={rr} strokeWidth="2.5" className="cb-ring-track" />
                  {v > 0 && it.split != null && it.split < v && <circle cx={C} cy={C} r={rr} strokeWidth="3" strokeLinecap="round" className="cb-ring-value-alltag" style={bogen(Math.max(v, 0.01))} />}
                  {v > 0 && (it.split == null || it.split > 0) && <circle cx={C} cy={C} r={rr} strokeWidth="2.5" strokeLinecap="round" className="cb-ring-value" style={bogen(Math.max(it.split == null ? v : Math.min(it.split, v), 0.01))} />}
                </g>
              );
            })}
          </g>
          {umrisse.map((d, i) => <path key={i} d={d} fill="none" stroke="var(--text-2)" strokeWidth="0.8" strokeLinejoin="round" opacity={i === 0 ? 0.4 : 0.22} />)}
          <g className="rosette-atem">
            {tage.map((t) => {
              const a = winkel(t.n);
              if (t.art === "kommt") {
                const [x, y] = pol(a, R0 + 14);
                return <circle key={t.n} cx={x} cy={y} r="1.8" fill="var(--axis)" />;
              }
              const len = t.wert === null ? 8 : laenge(t.wert);
              const [x1, y1] = pol(a, R0);
              const [x2, y2] = pol(a, R0 + len);
              const [hx, hy] = pol(a, R0 + len);
              return (
                <g key={t.n} className="rosette-blatt" style={{ ["--i" as string]: t.n }}>
                  {best?.n === t.n && <circle cx={hx} cy={hy} r="9" fill="var(--recovery-fg)" opacity="0.28" />}
                  {t.blut && (() => { const [bx, by] = pol(a, R0 - 7); return <line x1={bx} y1={by} x2={x1} y2={y1} stroke="var(--menses-fg)" strokeWidth="5.5" strokeLinecap="round" />; })()}
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={t.wert === null ? "var(--fill)" : farbe(t.wert)} strokeWidth="5.5" strokeLinecap="round" />
                  {t.art === "heute" && <circle cx={pol(a, R0 + len + 11)[0]} cy={pol(a, R0 + len + 11)[1]} r="2.6" fill="var(--focus-ring)" />}
                </g>
              );
            })}
          </g>
          {tage.map((t) => {
            const a = winkel(t.n);
            return (
              <g key={"m" + t.n}>
                {t.symptom && <circle cx={pol(a, R0 + 58)[0]} cy={pol(a, R0 + 58)[1]} r="3" fill="var(--warn)" />}
                {c.ovDay === t.n && (() => { const [sx, sy] = pol(a, R0 + 65); return <path d={`M${sx} ${sy - 6}L${sx + 1.6} ${sy - 1.6}L${sx + 6} ${sy}L${sx + 1.6} ${sy + 1.6}L${sx} ${sy + 6}L${sx - 1.6} ${sy + 1.6}L${sx - 6} ${sy}L${sx - 1.6} ${sy - 1.6}Z`} fill="var(--cycle-fg)" />; })()}
                <circle cx={pol(a, R0 + 24)[0]} cy={pol(a, R0 + 24)[1]} r="14" fill="transparent" tabIndex={0} role="button" aria-label={text(t)} aria-pressed={aktiv.n === t.n} className="rosette-treffer" onClick={() => setWahl(t.n)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setWahl(t.n); } }} />
              </g>
            );
          })}
        </svg>
        <div className="rosette-mitte">
          <b>{mitte}</b>
          <span>{warn ? "Hinweis" : rule.readiness.label}</span>
        </div>
      </div>
      <p className="rosette-text" role="status">{text(aktiv)}</p>
      {ringe.length > 0 && (
        <div className="rosette-ringe">
          {ringe.map((it) => (
            <Link key={it.key} href={it.href} className={"rosette-ringe-zeile cb-" + it.tone} aria-label={`${it.aria}. Details öffnen`}>
              <span className="rosette-ringe-punkt" aria-hidden="true" />
              <span className="rosette-ringe-name">{it.label}</span>
              <b>{it.center}</b>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
