"use client";

import { useState } from "react";
import EditSheet from "@/components/ui/EditSheet";

// Schlichte Strichfiguren je Übung, selbst gezeichnet aus Gelenkpunkten (keine Fremdbilder, keine Lizenzfragen).
// Seitenansicht nach rechts, viewBox 120 × 120. Farben aus den App-Variablen.
type P = [number, number];
type Pose = { h: P; s: P; p: P; k: P; f: P; e?: P; a?: P; k2?: P; f2?: P; bell?: P };
type Figur = { name: string; a: Pose; b: Pose; la: string; lb: string; muskeln: string[] };

const STAND: Pose = { h: [56, 22], s: [56, 36], p: [56, 70], k: [56, 92], f: [56, 112] };

const FIGUREN: Record<string, Figur> = {
  "goblet-squat": {
    name: "Goblet Squat", la: "Start", lb: "Unten", muskeln: ["Beine", "Gesäß", "Rumpf"],
    a: { h: [60, 20], s: [60, 34], p: [58, 68], k: [60, 90], f: [58, 112], e: [64, 54], a: [70, 46], bell: [74, 46] },
    b: { h: [54, 44], s: [52, 56], p: [38, 90], k: [66, 86], f: [58, 112], e: [66, 72], a: [70, 64], bell: [74, 64] },
  },
  "kettlebell-swing": {
    name: "Kettlebell Swing", la: "Unten", lb: "Oben", muskeln: ["Gesäß", "Rücken", "Schultern"],
    a: { h: [76, 46], s: [66, 52], p: [36, 72], k: [46, 92], f: [42, 112], e: [60, 72], a: [54, 92], bell: [54, 100] },
    b: { h: [50, 24], s: [50, 36], p: [50, 72], k: [50, 92], f: [50, 112], e: [68, 38], a: [84, 38], bell: [94, 38] },
  },
  liegestuetz: {
    name: "Liegestütz", la: "Oben", lb: "Unten", muskeln: ["Brust", "Arme", "Rumpf"],
    a: { h: [98, 56], s: [86, 62], p: [50, 78], k: [30, 86], f: [10, 94], e: [88, 82], a: [88, 100] },
    b: { h: [98, 88], s: [86, 90], p: [50, 96], k: [30, 98], f: [10, 100], e: [72, 96], a: [88, 106] },
  },
  "clean-press": {
    name: "Clean & Press", la: "Start", lb: "Oben", muskeln: ["Schultern", "Beine", "Rumpf"],
    a: { ...STAND, e: [58, 56], a: [58, 76], bell: [58, 84] },
    b: { h: [48, 26], s: [56, 38], p: [56, 70], k: [56, 92], f: [56, 112], e: [60, 24], a: [62, 10], bell: [62, 6] },
  },
  "rumaenisches-kreuzheben": {
    name: "Rumänisches Kreuzheben", la: "Oben", lb: "Unten", muskeln: ["Rückseite Beine", "Gesäß", "Rücken"],
    a: { ...STAND, e: [58, 52], a: [60, 72], bell: [62, 80] },
    b: { h: [90, 58], s: [80, 60], p: [46, 70], k: [48, 92], f: [48, 112], e: [80, 78], a: [82, 92], bell: [82, 100] },
  },
  ausfallschritt: {
    name: "Ausfallschritt", la: "Start", lb: "Unten", muskeln: ["Beine", "Gesäß"],
    a: { ...STAND, e: [58, 54], a: [58, 72], bell: [58, 80] },
    b: { h: [60, 30], s: [60, 44], p: [60, 76], k: [82, 84], f: [82, 112], k2: [44, 98], f2: [30, 112], e: [62, 60], a: [62, 76], bell: [62, 84] },
  },
  "tuerkischer-aufstieg": {
    name: "Türkischer Aufstieg", la: "Liegen", lb: "Stehen", muskeln: ["Rumpf", "Schultern", "Beine"],
    a: { h: [14, 100], s: [28, 100], p: [66, 100], k: [84, 86], f: [96, 100], e: [28, 82], a: [28, 66], bell: [28, 58] },
    b: { h: [50, 24], s: [50, 36], p: [50, 72], k: [50, 92], f: [50, 112], e: [52, 22], a: [52, 8], bell: [52, 6] },
  },
};

// Namen aus dem Plan und der Bibliothek den Figuren zuordnen
const ALIAS: [RegExp, string][] = [
  [/goblet/i, "goblet-squat"],
  [/swing/i, "kettlebell-swing"],
  [/liegest|push.?up/i, "liegestuetz"],
  [/clean|press/i, "clean-press"],
  [/rum[aä]nisch|romanian|rdl/i, "rumaenisches-kreuzheben"],
  [/ausfall|lunge/i, "ausfallschritt"],
  [/t[uü]rkisch|get.?up/i, "tuerkischer-aufstieg"],
];
export const figurFuer = (name: string): Figur | null => {
  const hit = ALIAS.find(([re]) => re.test(name));
  return hit ? FIGUREN[hit[1]] : null;
};

// Gleicher Look wie die Silhouette der Körperkarte (Gesundheit): Verlauf in Schiefergrau (--figur-*), feiner Rand, Haar, zarter Schimmer.
// Die Körperkarte selbst ist eine starre Vorder-/Rückansicht und taugt nicht für Posen, deshalb hier Posen im gleichen Stil.
// Beteiligte Muskelgruppen: dezente helle Flecken am Körper, in Slate-Blau (Amber bleibt Beschwerden vorbehalten).
const mitte = (a: P, b: P, t = 0.5): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const FLECK: Record<string, (p: Pose) => [P, number]> = {
  Beine: (p) => [mitte(p.p, p.k, 0.5), 8],
  "Rückseite Beine": (p) => [mitte(p.p, p.k, 0.5), 8],
  Gesäß: (p) => [p.p, 8],
  Rumpf: (p) => [mitte(p.s, p.p, 0.55), 9],
  Rücken: (p) => [mitte(p.s, p.p, 0.4), 8],
  Schultern: (p) => [p.s, 7],
  Brust: (p) => [mitte(p.s, p.p, 0.2), 7],
  Arme: (p) => [p.e ?? p.s, 6],
};

function Glied({ a, b, w }: { a: P; b: P; w: number }) {
  const d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  return (
    <>
      <path d={d} stroke="var(--figur-rand)" strokeWidth={w + 1.6} />
      <path d={d} stroke="url(#ub-fill)" strokeWidth={w} />
    </>
  );
}

function Figur({ p, muskeln }: { p: Pose; muskeln: string[] }) {
  return (
    <>
      <defs>
        <linearGradient id="ub-fill" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="120">
          <stop offset="0" stopColor="var(--figur-1)" />
          <stop offset=".55" stopColor="var(--figur-2)" />
          <stop offset="1" stopColor="var(--figur-3)" />
        </linearGradient>
        <radialGradient id="ub-glow" cx=".5" cy=".5" r=".6">
          <stop offset="0" stopColor="var(--training)" stopOpacity=".16" />
          <stop offset="1" stopColor="var(--training)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="62" rx="56" ry="52" fill="url(#ub-glow)" stroke="none" />
      {p.k2 && p.f2 && (<><Glied a={p.p} b={p.k2} w={11} /><Glied a={p.k2} b={p.f2} w={8} /></>)}
      <Glied a={p.s} b={p.p} w={14} />
      <Glied a={p.p} b={p.k} w={11} />
      <Glied a={p.k} b={p.f} w={8} />
      {p.e && p.a && (<><Glied a={p.s} b={p.e} w={7} /><Glied a={p.e} b={p.a} w={6} /></>)}
      <ellipse cx={p.h[0]} cy={p.h[1]} rx={7.5} ry={9} fill="url(#ub-fill)" stroke="var(--figur-rand)" strokeWidth={1} />
      <ellipse cx={p.h[0] - 1} cy={p.h[1] - 5} rx={6.5} ry={4.5} fill="var(--figur-haar)" stroke="none" />
      {muskeln.map((m) => {
        const f = FLECK[m]?.(p);
        if (!f) return null;
        return (
          <g key={m} stroke="none" fill="var(--training-fg)">
            <circle cx={f[0][0]} cy={f[0][1]} r={f[1]} opacity={0.32} />
            <circle cx={f[0][0]} cy={f[0][1]} r={2.4} />
          </g>
        );
      })}
      {p.bell && (
        <g stroke="none" fill="var(--figur-rand)">
          <circle cx={p.bell[0]} cy={p.bell[1] + 2} r={7} fill="var(--training)" />
          <path d={`M${p.bell[0] - 4} ${p.bell[1] - 3}a4 4 0 0 1 8 0`} fill="none" stroke="var(--training)" strokeWidth={2.5} />
        </g>
      )}
    </>
  );
}

function Svg({ pose, groesse, muskeln }: { pose: Pose; groesse: number; muskeln: string[] }) {
  return (
    <svg viewBox="0 0 120 120" width={groesse} height={groesse} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <Figur p={pose} muskeln={muskeln} />
    </svg>
  );
}

// Klein, als Tipp-Fläche neben dem Übungsnamen (öffnet das Blatt)
export function UebungsMini({ name, onClick }: { name: string; onClick: () => void }) {
  const f = figurFuer(name);
  if (!f) return null;
  return (
    <button type="button" className="uebung-mini" onClick={onClick} aria-label={`${name}: Bild öffnen`}>
      <Svg pose={f.b} groesse={44} muskeln={[]} />
    </button>
  );
}

// Beide Positionen nebeneinander (Blatt, Vorschau)
export function UebungsPaar({ name }: { name: string }) {
  const f = figurFuer(name);
  if (!f) return null;
  return (
    <>
      <div className="uebung-paar">
        <figure><Svg pose={f.a} groesse={150} muskeln={f.muskeln} /><figcaption className="meta">{f.la}</figcaption></figure>
        <figure><Svg pose={f.b} groesse={150} muskeln={f.muskeln} /><figcaption className="meta">{f.lb}</figcaption></figure>
      </div>
      <div className="chips">{f.muskeln.map((m) => <span key={m} className="chip chip-muted">{m}</span>)}</div>
    </>
  );
}

// Blatt mit beiden Positionen und den Muskelgruppen
export function UebungsBlatt({ name, offen, onClose }: { name: string; offen: boolean; onClose: () => void }) {
  const f = figurFuer(name);
  return (
    <EditSheet title={name} open={offen && !!f} onClose={onClose} instant>
      {f && <UebungsPaar name={name} />}
    </EditSheet>
  );
}

// Zustand für Aufrufer: welche Übung ist offen
export function useUebungsBlatt() {
  const [name, setName] = useState<string | null>(null);
  return { name, oeffnen: setName, schliessen: () => setName(null) };
}
