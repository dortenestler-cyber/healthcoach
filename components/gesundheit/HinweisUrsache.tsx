"use client";

// Gesundheit › Überblick (Konzept 1.12.): oben die Coach-Hinweise zu Gesundheitsthemen mit der Ursache:
// betroffener Wert, dein üblicher Bereich, kleine Kurve, was du tun kannst, Warnzeichen mit Verweis auf ärztliche Abklärung.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { hinweisFromUrl, markDone, markRead, useOpenHinweise, type CoachHinweis } from "@/lib/hinweise";
import { ART_LABEL } from "@/components/heute/HinweisKarte";

function Kurve({ label, werte }: { label: string; werte: number[] }) {
  if (werte.length < 2) return null;
  const lo = Math.min(...werte);
  const hi = Math.max(...werte);
  const span = hi - lo || 1;
  const pts = werte.map((v, i) => `${(i / (werte.length - 1)) * 100},${28 - ((v - lo) / span) * 24}`).join(" ");
  return (
    <div className="hinweis-kurve" role="img" aria-label={`${label} der letzten ${werte.length} Tage: von ${werte[0]} auf ${werte[werte.length - 1]}`}>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none">
        <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span className="meta">
        {label}, letzte {werte.length} Tage: {werte[0]} → {werte[werte.length - 1]}
      </span>
    </div>
  );
}

function Eintrag({ h, fokus }: { h: CoachHinweis; fokus: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const u = h.ursache;
  useEffect(() => {
    if (fokus) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [fokus]);
  return (
    <section ref={ref} className={"card hinweis" + (fokus ? " hinweis-fokus" : "")} data-art={h.art} data-bereich="gesundheit" aria-label={h.titel}>
      <div className="card-row">
        <span className="eyebrow hinweis-eyebrow">Coach · {ART_LABEL[h.art] ?? "Hinweis"}</span>
        {!h.gelesen_am && <span className="pill pill-sm">Neu</span>}
      </div>
      <h2 className="hinweis-titel">{h.titel}</h2>
      <p className="hinweis-text">{h.text}</p>
      {u && (u.wert || u.ueblich) && (
        <dl className="hinweis-werte">
          {u.wert && (
            <div>
              <dt className="meta">Heute</dt>
              <dd className="row-strong">{u.wert}</dd>
            </div>
          )}
          {u.ueblich && (
            <div>
              <dt className="meta">Üblich</dt>
              <dd>{u.ueblich}</dd>
            </div>
          )}
        </dl>
      )}
      {u?.kurve && <Kurve label={u.kurve.label} werte={u.kurve.werte} />}
      {u?.empfehlung && (
        <p className="hinweis-text">
          <strong>Was du tun kannst:</strong> {u.empfehlung}
        </p>
      )}
      {u?.warnung && <span className="meta">{u.warnung}</span>}
      <div className="pills wrap">
        <button type="button" className="btn btn-dark" onClick={() => markDone(h.id)}>
          Verstanden
        </button>
        {u?.link && (
          <Link href={u.link.href} className="btn btn-soft">
            {u.link.label}
          </Link>
        )}
      </div>
    </section>
  );
}

export default function HinweisUrsache() {
  const { list } = useOpenHinweise();
  const [target] = useState(hinweisFromUrl);
  const mine = list.filter((h) => h.bereich === "gesundheit");
  useEffect(() => {
    markRead(mine.filter((h) => !h.gelesen_am).map((h) => h.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine.map((h) => h.id + (h.gelesen_am ? "g" : "")).join()]);
  if (!mine.length) return null;
  return (
    <>
      {mine.map((h) => (
        <Eintrag key={h.id} h={h} fokus={h.id === target} />
      ))}
    </>
  );
}
