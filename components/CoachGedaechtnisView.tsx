"use client";

import PageHead from "@/components/PageHead";
import CoachReiter from "@/components/CoachReiter";
import { bestaetige, stimmtNicht, useGedaechtnis, vergessen, type Eintrag } from "@/lib/coachGedaechtnis";
import { longDate } from "@/lib/dates";

const ART: Record<Eintrag["art"], string> = { muster: "Muster", reaktion: "Reaktion", versuch: "Versuch", von_dir: "Von dir" };
const datum = (iso: string) => longDate(new Date(iso + "T12:00:00")).replace(/^\w+, /, "");

// Was sich der Coach merkt. Bestätigen, „Stimmt nicht“ (60 Tage Ruhe) oder vergessen (löscht den Eintrag)
export default function CoachGedaechtnisView() {
  const { list, geladen } = useGedaechtnis();
  const sichtbar = list.filter((e) => e.status !== "ruhend");
  return (
    <>
      <PageHead title="Coach" />
      <CoachReiter aktiv="/coach/gedaechtnis" />
      {geladen && !sichtbar.length && (
        <section className="card">
          <h2>Noch nichts gemerkt</h2>
          <p>Muster erscheinen, sobald sie sich in mindestens 5 Nächten zeigen. Im Chat merkt sich der Coach, was du mit „Merk dir: …“ sagst.</p>
        </section>
      )}
      <div className="gedaechtnis-liste">
        {sichtbar.map((e) => {
          const abgelehnt = e.status === "abgelehnt";
          return (
            <article key={e.id} className="gedaechtnis-eintrag">
              <div className="gedaechtnis-kopf">
                <span className="gedaechtnis-art" data-art={e.art}>{ART[e.art]}</span>
                <span>seit {datum(e.seit)}</span>
              </div>
              <span>{e.text}</span>
              {e.grundlage && <span className="meta">{e.grundlage}</span>}
              {abgelehnt && e.ruhe_bis && <span className="meta">Stimmt nicht, ruht bis {datum(e.ruhe_bis)}</span>}
              <div className="gedaechtnis-knoepfe">
                {e.art === "muster" && !abgelehnt && (
                  <>
                    <button type="button" onClick={() => bestaetige(e.id)}>{e.bestaetigt_am ? "Bestätigt" : "Stimmt"}</button>
                    <button type="button" onClick={() => stimmtNicht(e.id)}>Stimmt nicht</button>
                  </>
                )}
                <button type="button" onClick={() => vergessen(e.id)}>Vergessen</button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
