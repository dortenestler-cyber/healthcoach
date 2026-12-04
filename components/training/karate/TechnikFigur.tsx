"use client";

import { useId } from "react";
import type { Fokus, P, Pose } from "@/lib/karate/grundschule";

// Karate-Figuren im Stil der Übungsfiguren (components/training/kraft/UebungsBild.tsx) und der Körperkarte:
// Schiefergrau-Verlauf (--figur-*), feiner Rand, Haar, zarter Schimmer, beteiligte Muskeln als helle Flecken.
// Neu gegenüber den Kraftfiguren: zweiter Arm (e2, a2).
const mitte = (a: P, b: P, t = 0.5): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function Glied({ a, b, w, fill }: { a: P; b: P; w: number; fill: string }) {
  const d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  return (
    <>
      <path d={d} stroke="var(--figur-rand)" strokeWidth={w + 1.6} />
      <path d={d} stroke={fill} strokeWidth={w} />
    </>
  );
}

function flecken(p: Pose, fokus: Fokus[]): [P, number][] {
  const out: [P, number][] = [];
  for (const f of fokus) {
    if (f === "arm" && p.e && p.a) out.push([mitte(p.e, p.a), 6]);
    if (f === "arm2" && p.e2 && p.a2) out.push([mitte(p.e2, p.a2), 6]);
    if (f === "beine") out.push([mitte(p.p, p.k), 8], [mitte(p.p, p.k2), 8]);
    if (f === "bein2") out.push([mitte(p.k2, p.f2), 6], [mitte(p.p, p.k2), 8]);
    if (f === "rumpf") out.push([mitte(p.s, p.p, 0.55), 9]);
  }
  return out;
}

export default function TechnikFigur({ pose, fokus, groesse }: { pose: Pose; fokus: Fokus[]; groesse?: number }) {
  const id = useId().replace(/:/g, "");
  const fill = `url(#tf-${id})`;
  return (
    <svg viewBox="0 0 120 120" width={groesse} height={groesse} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="gs-figur">
      <defs>
        <linearGradient id={`tf-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="120">
          <stop offset="0" stopColor="var(--figur-1)" />
          <stop offset=".55" stopColor="var(--figur-2)" />
          <stop offset="1" stopColor="var(--figur-3)" />
        </linearGradient>
        <radialGradient id={`to-${id}`} cx=".5" cy=".5" r=".6">
          <stop offset="0" stopColor="var(--training)" stopOpacity=".16" />
          <stop offset="1" stopColor="var(--training)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="62" rx="56" ry="52" fill={`url(#to-${id})`} stroke="none" />
      {pose.e2 && pose.a2 && (<><Glied a={pose.s} b={pose.e2} w={7} fill={fill} /><Glied a={pose.e2} b={pose.a2} w={6} fill={fill} /></>)}
      <Glied a={pose.p} b={pose.k2} w={11} fill={fill} />
      <Glied a={pose.k2} b={pose.f2} w={8} fill={fill} />
      <Glied a={pose.s} b={pose.p} w={14} fill={fill} />
      <Glied a={pose.p} b={pose.k} w={11} fill={fill} />
      <Glied a={pose.k} b={pose.f} w={8} fill={fill} />
      {pose.e && pose.a && (<><Glied a={pose.s} b={pose.e} w={7} fill={fill} /><Glied a={pose.e} b={pose.a} w={6} fill={fill} /></>)}
      <ellipse cx={pose.h[0]} cy={pose.h[1]} rx={7.5} ry={9} fill={fill} stroke="var(--figur-rand)" strokeWidth={1} />
      <ellipse cx={pose.h[0] - 1} cy={pose.h[1] - 5} rx={6.5} ry={4.5} fill="var(--figur-haar)" stroke="none" />
      {flecken(pose, fokus).map(([xy, r], i) => (
        <g key={i} stroke="none" fill="var(--training-fg)">
          <circle cx={xy[0]} cy={xy[1]} r={r} opacity={0.32} />
          <circle cx={xy[0]} cy={xy[1]} r={2.4} />
        </g>
      ))}
    </svg>
  );
}
