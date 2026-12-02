"use client";

// Jahresring-Poster (Pitch Rosette, Stufe „Poster“): ein Ring je Zyklus, ältester innen, bis zu 13 Zyklen.
// Länge des Zyklus = voller Kreis, oben beginnt Tag 1. Helligkeit = Readiness (mehr ist heller), rosa Fuß an Blutungstagen.
// Teilen als Bild: das SVG wird mit festen Farben in ein PNG gezeichnet, per Teilen-Blatt oder als Download.
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import PageHead from "@/components/PageHead";
import Icon from "@/components/ui/Icon";
import { loadInsightData } from "@/lib/insightData";
import { isoDay } from "@/lib/dates";
import type { Data } from "@/lib/insights";
import { baueRinge, besterTag } from "@/lib/jahresring";

const C = 200;
const CY = 250;
const R0 = 44;
const RMAX = 168;
const pol = (deg: number, r: number) => [C + r * Math.sin((deg * Math.PI) / 180), CY - r * Math.cos((deg * Math.PI) / 180)] as const;
const farbe = (v: number) => (v < 3 ? "var(--recovery-1)" : v < 5 ? "var(--recovery-2)" : v < 6.5 ? "var(--recovery-3)" : v < 8.5 ? "var(--recovery-4)" : "var(--recovery-5)");
const kurz = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { month: "short", year: "2-digit" });

export default function Jahresring() {
  const [data, setData] = useState<Data | null>(null);
  const [fehler, setFehler] = useState("");
  const [info, setInfo] = useState("");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const heute = isoDay();

  useEffect(() => {
    loadInsightData(430).then(setData).catch((e) => setFehler(e instanceof Error ? e.message : String(e)));
  }, []);
  const ringe = useMemo(() => (data ? baueRinge(data, heute) : []), [data, heute]);
  const best = useMemo(() => besterTag(ringe), [ringe]);
  const mitWert = ringe.filter((r) => r.tage.some((t) => t.wert !== null)).length;
  const slot = Math.min(16, (RMAX - R0) / Math.max(1, ringe.length));
  const DICKE = slot * 0.78;

  // Feste Farben für das Bild: var(--x) durch den berechneten Wert ersetzen
  const alsPng = async (): Promise<Blob | null> => {
    const svg = svgRef.current;
    if (!svg) return null;
    const cs = getComputedStyle(document.documentElement);
    const text = new XMLSerializer().serializeToString(svg).replace(/var\((--[a-z0-9-]+)\)/g, (_, v: string) => cs.getPropertyValue(v).trim() || "#9aa3ae");
    const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
    const img = new Image();
    await new Promise<void>((ok, nein) => {
      img.onload = () => ok();
      img.onerror = () => nein(new Error("Bild konnte nicht erzeugt werden"));
      img.src = url;
    });
    const w = 1080;
    const h = 1350;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    return new Promise((ok) => cv.toBlob((b) => ok(b), "image/png"));
  };
  const teilen = async () => {
    setInfo("");
    try {
      const blob = await alsPng();
      if (!blob) return setInfo("Das Bild konnte nicht erzeugt werden.");
      const file = new File([blob], "jahresring.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Mein Jahresring" });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "jahresring.png";
      a.click();
      setInfo("Bild gespeichert.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setInfo("Das hat nicht geklappt: " + (e as Error).message);
    }
  };

  const satz = best ? `Am besten erholt warst du meist um Zyklustag ${best}.` : mitWert ? "Noch zu wenige Zyklen für ein Muster." : "";

  return (
    <>
      <Link href="/zyklus" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Zyklus</Link>
      <PageHead title="Jahresring" tone="zyklus" />
      {fehler && <p className="alert" role="alert">{fehler}</p>}
      {data && !ringe.length && <p className="hint">Noch kein Zyklus mit eingetragener Periode.</p>}
      {ringe.length > 0 && (
        <section className="card jahresring-karte" aria-label="Jahresring">
          {satz && <h2>{satz}</h2>}
          <svg ref={svgRef} viewBox="0 0 400 500" width="100%" role="img" aria-label={`Jahresring aus ${ringe.length} Zyklen, ${kurz(ringe[0].start)} bis ${kurz(heute)}`} xmlns="http://www.w3.org/2000/svg" className="jahresring-svg">
            <rect width="400" height="500" fill="var(--bg)" />
            <text x="200" y="34" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--text)" fontFamily="system-ui, sans-serif">Mein Jahresring</text>
            <g>
              {ringe.map((r, i) => {
                const r1 = R0 + i * slot;
                return (
                  <g key={r.start}>
                    {r.tage.map((t) => {
                      const a0 = ((t.n - 1) * 360) / r.laenge;
                      const a1 = (t.n * 360) / r.laenge - 0.8;
                      const [x1, y1] = pol(a0, r1 + DICKE / 2);
                      const [x2, y2] = pol(a1, r1 + DICKE / 2);
                      const noch = t.iso > heute;
                      return <path key={t.n} d={`M${x1} ${y1}A${r1 + DICKE / 2} ${r1 + DICKE / 2} 0 0 1 ${x2} ${y2}`} fill="none" strokeWidth={DICKE} stroke={noch ? "var(--track)" : t.wert === null ? "var(--fill)" : farbe(t.wert)} opacity={noch ? 0.5 : 1} />;
                    })}
                    {r.tage.filter((t) => t.blut).map((t) => {
                      const a = ((t.n - 0.5) * 360) / r.laenge;
                      const [x, y] = pol(a, r1 - 2);
                      return <circle key={"b" + t.n} cx={x} cy={y} r="1.6" fill="var(--menses-fg)" />;
                    })}
                  </g>
                );
              })}
              <line x1={C} y1={CY - R0 + 6} x2={C} y2={CY - R0 - ringe.length * slot - 4} stroke="var(--text-2)" strokeWidth="0.6" strokeDasharray="2 3" opacity="0.6" />
              <text x={C} y={CY - 2} textAnchor="middle" fontSize="30" fontWeight="700" fill="var(--text)" fontFamily="system-ui, sans-serif">{ringe.length}</text>
              <text x={C} y={CY + 16} textAnchor="middle" fontSize="12" fill="var(--text-2)" fontFamily="system-ui, sans-serif">{ringe.length === 1 ? "Zyklus" : "Zyklen"}</text>
            </g>
            <text x="200" y="470" textAnchor="middle" fontSize="12" fill="var(--text-2)" fontFamily="system-ui, sans-serif">{kurz(ringe[0].start)} bis {kurz(heute)} · innen der älteste Zyklus</text>
            <text x="200" y="488" textAnchor="middle" fontSize="11" fill="var(--text-2)" fontFamily="system-ui, sans-serif">Heller = besser erholt · Health Coach</text>
          </svg>
          <button type="button" className="btn btn-primary btn-44" onClick={teilen}>Als Bild teilen</button>
          {info && <p className="hint" role="status">{info}</p>}
        </section>
      )}
    </>
  );
}
