"use client";

// Coach-Hinweise als Banner (Konzept coach-banner, 12.12.): oben unter der Statusleiste, Sage-Glas wie der Toast.
// Ein Banner zur Zeit. Training und Abend 6 Sekunden, Gesundheit bleibt bis zum Tipp. Nach oben wischen schließt.
// Läuft ein Toast, wartet das Banner. Liegt im body (Portal), nie in einer Karte.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { markDone, markRead, setReaktion, useOpenHinweise, type CoachHinweis } from "@/lib/hinweise";
import { musterAblehnen } from "@/lib/coachGedaechtnis";
import { useToastAktiv } from "@/lib/toastStatus";

const LABEL: Record<string, string> = { training: "Training", sauna: "Sauna", abend: "Abend", koffein: "Koffein", infekt: "Gesundheit", warnung: "Gesundheit", periode: "Zyklus", ursache: "Warum", reaktion: "Eintrag" };
const SEKUNDEN = 6;
const SEKUNDEN_URSACHE = 9; // vier Zeilen Text brauchen länger
const KEY = "hc_banner_gesehen";

function gesehen(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}
function merke(id: string) {
  try {
    const s = gesehen();
    s.add(id);
    sessionStorage.setItem(KEY, JSON.stringify([...s].slice(-50)));
  } catch {
    /* ohne Speicher: Banner kann bei Neuladen erneut kommen */
  }
}

export default function CoachBanner() {
  const { list } = useOpenHinweise();
  const toast = useToastAktiv();
  const pathname = usePathname();
  const router = useRouter();
  const [weg, setWeg] = useState<Set<string>>(new Set());
  const [pos, setPos] = useState(0);
  const start = useRef<number | null>(null);

  const warteschlange = list
    .filter((h) => !h.gelesen_am && !weg.has(h.id))
    .filter((h) => !gesehen().has(h.id))
    .sort((a, b) => Number(b.bereich === "gesundheit") - Number(a.bereich === "gesundheit"));
  const h: CoachHinweis | undefined = warteschlange[0];
  const sichtbar = !!h && !toast && !pathname.startsWith("/coach");
  const gesundheit = h?.bereich === "gesundheit";

  const schliessen = (x: CoachHinweis, gelesen: boolean) => {
    merke(x.id);
    if (gelesen) markRead([x.id]);
    setWeg((s) => new Set(s).add(x.id));
  };

  useEffect(() => {
    if (!h) setPos(0);
  }, [h]);
  useEffect(() => {
    if (sichtbar) setPos((p) => p + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sichtbar, h?.id]);

  // Training und Abend verschwinden nach 6 Sekunden; Gesundheit bleibt
  useEffect(() => {
    if (!sichtbar || !h || gesundheit) return;
    const t = setTimeout(() => schliessen(h, true), (h.art === "ursache" ? SEKUNDEN_URSACHE : SEKUNDEN) * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sichtbar, h?.id, gesundheit]);

  if (!sichtbar || !h || typeof document === "undefined") return null;

  const href = gesundheit ? `/gesundheit?hinweis=${h.id}` : (h.ursache?.link?.href ?? `/?hinweis=${h.id}`);
  const ansehen = () => {
    schliessen(h, true);
    router.push(href);
  };
  const reaktion = h.art === "reaktion";
  const ursache = h.art === "ursache";
  const stimmtNicht = () => {
    if (h.ursache?.muster) musterAblehnen(h.ursache.muster, h.text);
    setReaktion(h.id, "stimmt_nicht");
    markDone(h.id);
    schliessen(h, false);
  };
  const ok = () => {
    setReaktion(h.id, "ok");
    schliessen(h, true);
  };

  return createPortal(
    <div
      key={h.id}
      className={"toast coach-banner" + (gesundheit ? " coach-banner-warn" : "")}
      role="status"
      aria-live="polite"
      onPointerDown={(e) => (start.current = e.clientY)}
      onPointerUp={(e) => {
        if (start.current !== null && e.clientY - start.current < -30) schliessen(h, true);
        start.current = null;
      }}
      onPointerCancel={() => (start.current = null)}
    >
      <div className="coach-banner-kopf">
        <span className="coach-banner-marke" aria-hidden="true">C</span>
        <span className="coach-banner-art">Coach · {LABEL[h.art] ?? "Hinweis"}</span>
        <span className="coach-banner-zeit">{warteschlange.length + pos - 1 > 1 ? `${pos} von ${warteschlange.length + pos - 1}` : "jetzt"}</span>
      </div>
      <div className="coach-banner-titel">{h.titel}</div>
      <p className="coach-banner-text">{h.text}</p>
      <div className="coach-banner-knoepfe">
        {reaktion ? (
          <>
            <button type="button" className="toast-action" onClick={stimmtNicht}>Stimmt nicht</button>
            <button type="button" className="toast-action coach-banner-haupt" onClick={ok}>Ok</button>
          </>
        ) : (
          <>
            {gesundheit ? (
              <button type="button" className="toast-action" onClick={() => { markDone(h.id); schliessen(h, false); }}>Verstanden</button>
            ) : ursache ? (
              <button type="button" className="toast-action" onClick={ok}>Verstanden</button>
            ) : (
              <button type="button" className="toast-action" onClick={() => schliessen(h, true)}>Später</button>
            )}
            <button type="button" className="toast-action coach-banner-haupt" onClick={ansehen}>{gesundheit ? "Mehr" : ursache ? "Warum?" : "Ansehen"}</button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
