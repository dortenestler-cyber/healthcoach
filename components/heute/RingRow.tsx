"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent } from "react";
import { ValueRing } from "@/components/charts";
import { ringItems } from "@/components/heute/ringItems";
import type { DayRule } from "@/lib/cycle";
import type { Data } from "@/lib/insights";

const COPIES = 5; // Endlos-Schleife: die Reihe liegt fünfmal nebeneinander, echt ist nur die mittlere
const MID = 2;
const IDLE_MS = 140;

// Größe nach Abstand zur Mitte (in Ringen): Mitte 1, Nachbarn 0,74, danach 0,6
function scaleAt(d: number) {
  return 1 - 0.26 * Math.min(d, 1) - 0.14 * Math.max(0, Math.min(d - 1, 1));
}

// Breite, ab der alle Ringe nebeneinander passen (Readiness 120 px, die anderen 92 px). Darunter: Rondell.
const staticMin = (n: number) => 128 + (n - 1) * 100;
const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// „Dein Tag“: Ringe als Rondell. Der Ring in der Mitte ist groß, nach außen werden sie kleiner,
// fließend beim Wischen. Hinter dem letzten Ring kommt wieder der erste (Endlos-Schleife).
// Tipp auf einen äußeren Ring dreht ihn in die Mitte, Tipp auf den mittleren öffnet die Detailseite.
// Nach dem Wischen meldet onCenter den Ring in der Mitte (für die Erklärkarte darunter).
// Ist genug Platz (Computer), stehen alle Ringe nebeneinander, Readiness groß, und onCenter meldet Readiness.
export default function RingRow({ day, data, rule, nowMinute, showLoad, showGarmin, showCycle, onCenter }: { day: string; data: Data; rule: DayRule; nowMinute: number; showLoad: boolean; showGarmin: boolean; showCycle: boolean; onCenter?: (key: string) => void }) {
  const wrapRef = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [isStatic, setStatic] = useState(false);
  const centerCb = useRef(onCenter);
  centerCb.current = onCenter;
  const frame = useRef(0);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const items = ringItems(day, data, rule, nowMinute, { showLoad, showGarmin, showCycle });
  const n = items.length;
  const carousel = useCallback(() => (wrapRef.current?.clientWidth ?? 0) < staticMin(n), [n]);
  const mainIdx = Math.max(0, items.findIndex((it) => it.main));

  const cells = useCallback(() => Array.from(row.current?.querySelectorAll<HTMLElement>(".ring-strip-cell") ?? []), []);

  const centerIndex = useCallback(() => {
    const r = row.current;
    if (!r) return -1;
    const mid = r.scrollLeft + r.clientWidth / 2;
    let best = -1;
    let bestD = Infinity;
    cells().forEach((c, i) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }, [cells]);

  // Größe, Helligkeit und Mitte nach der aktuellen Wischposition setzen
  const paint = useCallback(() => {
    const r = row.current;
    if (!r || !carousel()) return;
    const all = cells();
    if (all.length < 2) return;
    const step = all[1].offsetLeft - all[0].offsetLeft || 1;
    const mid = r.scrollLeft + r.clientWidth / 2;
    let best: HTMLElement | null = null;
    let bestD = Infinity;
    for (const c of all) {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) / step;
      const k = scaleAt(d);
      c.style.setProperty("--k", k.toFixed(3));
      c.style.setProperty("--o", (0.62 + 0.38 * ((k - 0.6) / 0.4)).toFixed(3));
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    for (const c of all) c.classList.toggle("is-center", c === best);
  }, [cells]);

  const scrollToIdx = useCallback(
    (i: number, smooth: boolean) => {
      const r = row.current;
      const c = cells()[i];
      if (!r || !c) return;
      r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: smooth && !calm() ? "smooth" : "auto" });
    },
    [cells],
  );

  // Endlos-Schleife: nach dem Wischen unsichtbar zurück in die mittlere Reihe springen
  const wrap = useCallback(() => {
    const r = row.current;
    if (!r || !carousel() || n === 0) return;
    const all = cells();
    const i = centerIndex();
    const copy = Math.floor(i / n);
    if (i < 0 || copy === MID || !all[n]) return;
    const width = all[n].offsetLeft - all[0].offsetLeft;
    r.scrollLeft += (MID - copy) * width;
  }, [cells, centerIndex, n]);

  // Ring in der Mitte melden (nur wenn er wechselt). Ohne Rondell gilt Readiness.
  const lastKey = useRef<string | null>(null);
  const report = useCallback(() => {
    const i = carousel() ? centerIndex() : -1;
    const key = (i >= 0 ? cells()[i]?.dataset.key : null) ?? "readiness";
    if (key !== lastKey.current) {
      lastKey.current = key;
      centerCb.current?.(key);
    }
  }, [carousel, centerIndex, cells]);

  // Rondell oder alle nebeneinander, je nach Platz
  useLayoutEffect(() => {
    setStatic(!carousel());
  }, [carousel]);

  // Beim Öffnen, beim Tageswechsel und beim Umschalten des Modus steht Readiness in der Mitte
  useLayoutEffect(() => {
    if (carousel()) {
      scrollToIdx(MID * n + mainIdx, false);
      paint();
    }
    report();
  }, [day, n, mainIdx, isStatic, carousel, scrollToIdx, paint, report]);

  useEffect(() => {
    const r = row.current;
    if (!r) return;
    const settle = () => {
      clearTimeout(idle.current);
      wrap();
      paint();
      report();
    };
    const onScroll = () => {
      if (!calm()) {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(paint);
      }
      clearTimeout(idle.current);
      idle.current = setTimeout(settle, IDLE_MS);
    };
    const onResize = () => {
      const c = carousel();
      setStatic(!c);
      if (c) scrollToIdx(centerIndex() < 0 ? MID * n + mainIdx : centerIndex(), false);
      paint();
      report();
    };
    r.addEventListener("scroll", onScroll, { passive: true });
    r.addEventListener("scrollend", settle);
    window.addEventListener("resize", onResize);
    return () => {
      r.removeEventListener("scroll", onScroll);
      r.removeEventListener("scrollend", settle);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame.current);
      clearTimeout(idle.current);
    };
  }, [wrap, paint, report, carousel, scrollToIdx, centerIndex, n, mainIdx]);

  // Äußerer Ring: erst in die Mitte drehen. Mittlerer Ring: Detailseite öffnen.
  const onTap = (e: MouseEvent<HTMLAnchorElement>, i: number) => {
    if (!carousel() || centerIndex() === i) return;
    e.preventDefault();
    scrollToIdx(i, true);
  };

  // Mit Tastatur oder VoiceOver: der fokussierte Ring wandert in die Mitte
  const onFocus = (e: FocusEvent<HTMLAnchorElement>, i: number) => {
    if (carousel() && e.currentTarget.matches(":focus-visible") && centerIndex() !== i) scrollToIdx(i, true);
  };

  return (
    <section className="ring-strip-wrap" aria-label="Dein Tag" ref={wrapRef}>
      <div className={"ring-strip" + (isStatic ? " is-static" : "")} ref={row}>
        {Array.from({ length: COPIES }, (_, c) =>
          items.map((it, j) => {
            const i = c * n + j;
            const real = c === MID;
            return (
              <Link
                key={`${c}-${it.key}`}
                href={it.href}
                data-key={it.key}
                className={"ring-strip-cell" + (it.main ? " is-main" : "") + (real ? "" : " is-copy")}
                aria-label={`${it.aria}. Details öffnen`}
                aria-hidden={real ? undefined : true}
                tabIndex={real ? undefined : -1}
                onClick={(e) => onTap(e, i)}
                onFocus={(e) => onFocus(e, i)}
              >
                <span className="ring-strip-label">{it.label}</span>
                <span className="ring-strip-ring">
                  <ValueRing tone={it.tone} size={120} value={it.value} split={it.split} target={it.target} center={it.center} caption={it.word} label={it.aria} />
                </span>
              </Link>
            );
          }),
        )}
      </div>
    </section>
  );
}
