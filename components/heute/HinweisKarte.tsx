"use client";

// Coach-Hinweise auf Heute (Konzept 1.12.): Karte direkt unter dem Gruß. Der wichtigste Hinweis steht offen,
// weitere hinter „+ n weitere“. „Verstanden“ blendet den Hinweis ganz aus. Wer die Mitteilung getippt hat (?hinweis=…),
// sieht diesen Hinweis zuerst, hervorgehoben.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { hinweisFromUrl, markDone, markRead, useOpenHinweise, type CoachHinweis } from "@/lib/hinweise";

export const ART_LABEL: Record<string, string> = { training: "Training", sauna: "Sauna", abend: "Tagesabschluss", koffein: "Koffein", infekt: "Gesundheit", warnung: "Warnung", periode: "Zyklus" };

function Eintrag({ h, fokus, mehr }: { h: CoachHinweis; fokus: boolean; mehr: boolean }) {
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (fokus) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [fokus]);
  const href = h.bereich === "gesundheit" ? `/gesundheit?hinweis=${h.id}` : h.ursache?.link?.href;
  const label = h.bereich === "gesundheit" ? "Ursache ansehen" : (h.ursache?.link?.label ?? "Mehr");
  return (
    <section ref={ref} className={"card hinweis" + (fokus ? " hinweis-fokus" : "")} data-art={h.art} data-bereich={h.bereich} aria-label={h.titel}>
      <div className="card-row">
        <span className="eyebrow hinweis-eyebrow">Coach · {ART_LABEL[h.art] ?? "Hinweis"}</span>
        {!h.gelesen_am && <span className="pill pill-sm">Neu</span>}
      </div>
      <h2 className="hinweis-titel">{h.titel}</h2>
      <p className="hinweis-text">{h.text}</p>
      {mehr && (
        <div className="pills wrap">
          <button type="button" className="btn btn-dark" disabled={busy} onClick={() => { setBusy(true); markDone(h.id); }}>
            Verstanden
          </button>
          {href && (
            <Link href={href} className="btn btn-soft">
              {label}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

export default function HinweisKarte() {
  const { list } = useOpenHinweise();
  const [alle, setAlle] = useState(false);
  const [target] = useState(hinweisFromUrl);
  // Der getippte Hinweis zuerst
  const sorted = target ? [...list].sort((a, b) => (a.id === target ? -1 : b.id === target ? 1 : 0)) : list;
  const first = sorted[0];
  const rest = sorted.slice(1);
  const shown = alle ? sorted : first ? [first] : [];

  useEffect(() => {
    markRead(shown.filter((h) => !h.gelesen_am).map((h) => h.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.map((h) => h.id + (h.gelesen_am ? "g" : "")).join()]);

  if (!first) return null;
  return (
    <>
      {shown.map((h) => (
        <Eintrag key={h.id} h={h} fokus={h.id === target} mehr />
      ))}
      {!alle && rest.length > 0 && (
        <button type="button" className="btn btn-soft hinweis-weitere" onClick={() => setAlle(true)}>
          + {rest.length} weitere
        </button>
      )}
    </>
  );
}
