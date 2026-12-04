"use client";

import { useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import { MUSKELN } from "@/lib/uebungenKatalog";
import { MASCHINEN_FIGUREN, type Pose as MPose } from "@/lib/maschinenFiguren";
import { FREI_FIGUREN, freiBild } from "@/lib/freiFiguren";

// Schlichte Strichfiguren je Übung, selbst gezeichnet aus Gelenkpunkten (keine Fremdbilder, keine Lizenzfragen).
// Seitenansicht nach rechts, viewBox 120 × 120. Farben aus den App-Variablen.
type P = [number, number];
type Pose = MPose;
type Figur = { name: string; a: Pose; b: Pose; la: string; lb: string; muskeln: string[]; halten?: boolean };
type Art = "kb" | "kh" | "lh" | null;
export const FIGUR_KEYS = () => Object.keys(FIGUREN);

const STAND: Pose = { h: [56, 22], s: [56, 36], p: [56, 70], k: [56, 92], f: [56, 112] };

const FIGUREN: Record<string, Figur> = {
  "goblet-squat": {
    name: "Goblet Squat", la: "Start", lb: "Unten", muskeln: ["quads", "gesaess", "rumpf"],
    a: { h: [60, 20], s: [60, 34], p: [58, 68], k: [60, 90], f: [58, 112], e: [64, 54], a: [70, 46], bell: [74, 46] },
    b: { h: [54, 44], s: [52, 56], p: [38, 90], k: [66, 86], f: [58, 112], e: [66, 72], a: [70, 64], bell: [74, 64] },
  },
  "kettlebell-swing": {
    name: "Kettlebell Swing", la: "Unten", lb: "Oben", muskeln: ["gesaess", "ruecken", "schultern"],
    a: { h: [76, 46], s: [66, 52], p: [36, 72], k: [46, 92], f: [42, 112], e: [60, 72], a: [54, 92], bell: [54, 100] },
    b: { h: [50, 24], s: [50, 36], p: [50, 72], k: [50, 92], f: [50, 112], e: [68, 38], a: [84, 38], bell: [94, 38] },
  },
  liegestuetz: {
    name: "Liegestütz", la: "Oben", lb: "Unten", muskeln: ["brust", "trizeps", "rumpf"],
    a: { h: [98, 56], s: [86, 62], p: [50, 78], k: [30, 86], f: [10, 94], e: [88, 82], a: [88, 100] },
    b: { h: [98, 88], s: [86, 90], p: [50, 96], k: [30, 98], f: [10, 100], e: [72, 96], a: [88, 106] },
  },
  "clean-press": {
    name: "Clean & Press", la: "Start", lb: "Oben", muskeln: ["schultern", "quads", "rumpf"],
    a: { ...STAND, e: [58, 56], a: [58, 76], bell: [58, 84] },
    b: { h: [48, 26], s: [56, 38], p: [56, 70], k: [56, 92], f: [56, 112], e: [60, 24], a: [62, 10], bell: [62, 6] },
  },
  "rumaenisches-kreuzheben": {
    name: "Rumänisches Kreuzheben", la: "Oben", lb: "Unten", muskeln: ["beinbeuger", "gesaess", "ruecken"],
    a: { ...STAND, e: [58, 52], a: [60, 72], bell: [62, 80] },
    b: { h: [90, 58], s: [80, 60], p: [46, 70], k: [48, 92], f: [48, 112], e: [80, 78], a: [82, 92], bell: [82, 100] },
  },
  ausfallschritt: {
    name: "Ausfallschritt", la: "Start", lb: "Unten", muskeln: ["quads", "gesaess"],
    a: { ...STAND, e: [58, 54], a: [58, 72], bell: [58, 80] },
    b: { h: [60, 30], s: [60, 44], p: [60, 76], k: [82, 84], f: [82, 112], k2: [44, 98], f2: [30, 112], e: [62, 60], a: [62, 76], bell: [62, 84] },
  },
  "tuerkischer-aufstieg": {
    name: "Türkischer Aufstieg", la: "Liegen", lb: "Stehen", muskeln: ["rumpf", "schultern", "quads"],
    a: { h: [14, 100], s: [28, 100], p: [66, 100], k: [84, 86], f: [96, 100], e: [28, 82], a: [28, 66], bell: [28, 58] },
    b: { h: [50, 24], s: [50, 36], p: [50, 72], k: [50, 92], f: [50, 112], e: [52, 22], a: [52, 8], bell: [52, 6] },
  },
  ...MASCHINEN_FIGUREN,
  ...FREI_FIGUREN,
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
const FLECK: Record<string, (p: Pose) => [P, number][]> = {
  quads: (p) => [[mitte(p.p, p.k, 0.5), 8]],
  beinbeuger: (p) => [[mitte(p.p, p.k, 0.5), 8]],
  gesaess: (p) => [[p.p, 8]],
  rumpf: (p) => [[mitte(p.s, p.p, 0.55), 9]],
  ruecken: (p) => [[mitte(p.s, p.p, 0.4), 8]],
  schultern: (p) => [[p.s, 7]],
  brust: (p) => [[mitte(p.s, p.p, 0.2), 7]],
  trizeps: (p) => [[p.e ? mitte(p.s, p.e, 0.6) : p.s, 6]],
  bizeps: (p) => [[p.e ? mitte(p.s, p.e, 0.6) : p.s, 6]],
  unterarme: (p) => [[p.e && p.a ? mitte(p.e, p.a, 0.5) : p.s, 5]],
  nacken: (p) => [[mitte(p.h, p.s, 0.8), 6]],
  waden: (p) => [[mitte(p.k, p.f, 0.5), 6]],
  ganz: (p) => [[mitte(p.s, p.p, 0.5), 8], [mitte(p.p, p.k, 0.5), 7], [p.s, 6]],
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

function Figur({ p, muskeln, art }: { p: Pose; muskeln: string[]; art: Art }) {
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
      {p.m && (
        <g stroke="var(--muted)" opacity={0.55}>
          {p.m.map((t, i) => (t[0] === t[2] && t[1] === t[3]
            ? <circle key={i} cx={t[0]} cy={t[1]} r={(t[4] ?? 4) / 2} fill="var(--muted)" stroke="none" />
            : <path key={i} d={`M${t[0]} ${t[1]}L${t[2]} ${t[3]}`} strokeWidth={t[4] ?? 2} />))}
        </g>
      )}
      {p.seil && (p.seilFuss ? p.f2 : p.a) && (
        <g stroke="none">
          <path d={`M${p.seil[0]} ${p.seil[1]}L${(p.seilFuss ? p.f2! : p.a!)[0]} ${(p.seilFuss ? p.f2! : p.a!)[1]}`} stroke="var(--training)" strokeWidth={1.2} opacity={0.85} />
          <circle cx={p.seil[0]} cy={p.seil[1]} r={3} fill="none" stroke="var(--training)" strokeWidth={1.2} />
        </g>
      )}
      {p.k2 && p.f2 && (<><Glied a={p.p} b={p.k2} w={11} /><Glied a={p.k2} b={p.f2} w={8} /></>)}
      {p.e2 && p.a2 && (<><Glied a={p.s} b={p.e2} w={7} /><Glied a={p.e2} b={p.a2} w={6} /></>)}
      <Glied a={p.s} b={p.p} w={14} />
      <Glied a={p.p} b={p.k} w={11} />
      <Glied a={p.k} b={p.f} w={8} />
      {p.e && p.a && (<><Glied a={p.s} b={p.e} w={7} /><Glied a={p.e} b={p.a} w={6} /></>)}
      <ellipse cx={p.h[0]} cy={p.h[1]} rx={7.5} ry={9} fill="url(#ub-fill)" stroke="var(--figur-rand)" strokeWidth={1} />
      <ellipse cx={p.h[0] - 1} cy={p.h[1] - 5} rx={6.5} ry={4.5} fill="var(--figur-haar)" stroke="none" />
      {muskeln.map((m) => {
        const f = FLECK[m]?.(p);
        if (!f) return null;
        return f.map(([xy, r], i) => (
          <g key={m + i} stroke="none" fill="var(--training-fg)">
            <circle cx={xy[0]} cy={xy[1]} r={r} opacity={0.32} />
            <circle cx={xy[0]} cy={xy[1]} r={2.4} />
          </g>
        ));
      })}
      {art && [p.bell, p.bell2].map((b, i) => b && (
        <g key={i} stroke="none">
          {art === "kb" && (<>
            <circle cx={b[0]} cy={b[1] + 2} r={7} fill="var(--training)" />
            <path d={`M${b[0] - 4} ${b[1] - 3}a4 4 0 0 1 8 0`} fill="none" stroke="var(--training)" strokeWidth={2.5} />
          </>)}
          {art === "kh" && <circle cx={b[0]} cy={b[1]} r={5} fill="var(--training)" />}
          {art === "lh" && (<>
            <circle cx={b[0]} cy={b[1]} r={8} fill="var(--training)" opacity={0.55} />
            <circle cx={b[0]} cy={b[1]} r={8} fill="none" stroke="var(--training)" strokeWidth={1.6} />
            <circle cx={b[0]} cy={b[1]} r={2.2} fill="var(--training)" />
          </>)}
        </g>
      ))}
    </>
  );
}

function Svg({ pose, groesse, muskeln, art = "kb" }: { pose: Pose; groesse: number; muskeln: string[]; art?: Art }) {
  return (
    <svg viewBox="0 0 120 120" width={groesse} height={groesse} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <Figur p={pose} muskeln={muskeln} art={art} />
    </svg>
  );
}

// Beschreibung einer Übung für die Darstellung. bild: Schlüssel der Figur; null = allgemeine Silhouette; fehlt = nach Name suchen.
export type Beschr = { name: string; bild?: string | null; muskeln?: string[]; geraet?: string };
const ALLGEMEIN: Figur = { name: "", a: { ...STAND, e: [58, 56], a: [58, 76] }, b: { ...STAND, e: [58, 56], a: [58, 76] }, la: "", lb: "", muskeln: [] };
const artVon = (g?: string): Art => (!g || g === "kettlebell" ? "kb" : g === "kurzhantel" || g === "sonstiges" ? "kh" : g === "langhantel" ? "lh" : null);
const aufloesen = (b: Beschr): { f: Figur; muskeln: string[]; art: Art; einzeln: boolean } => {
  const f = b.bild ? FIGUREN[b.bild] ?? ALLGEMEIN : b.bild === null ? ALLGEMEIN : figurFuer(b.name) ?? FIGUREN[freiBild(b.geraet ?? "", b.name) ?? ""] ?? ALLGEMEIN;
  return { f, muskeln: b.muskeln ?? f.muskeln, art: artVon(b.geraet), einzeln: f === ALLGEMEIN || !!f.halten };
};

// Klein, als Tipp-Fläche neben dem Übungsnamen (öffnet das Blatt)
export function UebungsMini({ b, onClick }: { b: Beschr; onClick: () => void }) {
  const r = aufloesen(b);
  return (
    <button type="button" className="uebung-mini" onClick={onClick} aria-label={`${b.name}: Bild öffnen`}>
      <Svg pose={r.f.b} groesse={44} muskeln={[]} art={r.art} />
    </button>
  );
}

// Beide Positionen nebeneinander (Blatt, Vorschau)
export function UebungsPaar({ b }: { b: Beschr }) {
  const r = aufloesen(b);
  return (
    <>
      <div className="uebung-paar">
        <figure><Svg pose={r.f.a} groesse={150} muskeln={r.muskeln} art={r.art} />{r.f.la && <figcaption className="meta">{r.f.la}</figcaption>}</figure>
        {!r.einzeln && <figure><Svg pose={r.f.b} groesse={150} muskeln={r.muskeln} art={r.art} /><figcaption className="meta">{r.f.lb}</figcaption></figure>}
      </div>
      <div className="chips">{r.muskeln.map((m) => <span key={m} className="chip chip-muted">{MUSKELN[m] ?? m}</span>)}</div>
    </>
  );
}

// Blatt mit beiden Positionen und den Muskelgruppen
export function UebungsBlatt({ b, offen, onClose }: { b: Beschr | null; offen: boolean; onClose: () => void }) {
  return (
    <EditSheet title={b?.name ?? ""} open={offen && !!b} onClose={onClose} instant>
      {b && <UebungsPaar b={b} />}
    </EditSheet>
  );
}

// Zustand für Aufrufer: welche Übung ist offen
export function useUebungsBlatt() {
  const [b, setB] = useState<Beschr | null>(null);
  return { b, oeffnen: setB, schliessen: () => setB(null) };
}
