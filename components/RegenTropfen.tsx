"use client";

import { useEffect, useRef } from "react";

// Regentropfen wie an einer Fensterscheibe (Canvas, nur im oberen Teil des Wetter-Hintergrunds).
// Tropfen perlen nach und nach an, einige laufen langsam hinunter und hinterlassen eine feine, kaum sichtbare Spur.
// Nach etwa neun Sekunden steht alles still, danach wird nichts mehr gezeichnet. Bei „Bewegung reduzieren“ erscheint sofort der Endzustand.
// Das umgedrehte Himmelsbild im Tropfen ist gezeichnet, nicht physikalisch berechnet.
const HOEHE = 640;
const ANZ_PRO_FLAECHE = 2800; // px² je Tropfen
const ANFANG_DAUER = 6; // Sekunden, in denen Tropfen anperlen

type Tropfen = { x: number; y: number; r: number; t0: number; lauf: boolean; start: number; strecke: number; tempo: number; wob: number; sy: number; fertig: boolean };

function farbe(el: Element, name: string, fallback: string) {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v || fallback;
}

export default function RegenTropfen() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const W = cv.clientWidth || window.innerWidth;
    const H = HOEHE;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const x = ctx;
    x.scale(dpr, dpr);

    // Himmel für das gespiegelte Bild im Tropfen: aus den Farben des Hintergrunds
    const host = cv.parentElement ?? cv;
    const sky = document.createElement("canvas");
    sky.width = Math.round(W * dpr);
    sky.height = Math.round(H * dpr);
    const sx = sky.getContext("2d");
    if (!sx) return;
    sx.scale(dpr, dpr);
    const g = sx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, farbe(host, "--h1", "#46576f"));
    g.addColorStop(0.6, farbe(host, "--h2", "#1c2636"));
    g.addColorStop(1, "#0b0d10");
    sx.fillStyle = g;
    sx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      const cx = Math.random() * W, cy = Math.random() * H * 0.7, r = 60 + Math.random() * 120;
      const hell = Math.random() < 0.5;
      const rg = sx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, hell ? "rgba(170,185,205,0.28)" : "rgba(10,14,20,0.3)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      sx.fillStyle = rg;
      sx.fillRect(0, 0, W, H);
    }

    // Spuren landen auf einer eigenen Fläche und werden nur einmal gezeichnet
    const spur = document.createElement("canvas");
    spur.width = cv.width;
    spur.height = cv.height;
    const tx = spur.getContext("2d");
    if (!tx) return;
    tx.scale(dpr, dpr);
    tx.lineCap = "round";

    const rand = Math.random;
    const drops: Tropfen[] = [];
    const n = Math.round((W * H) / ANZ_PRO_FLAECHE);
    for (let i = 0; i < n; i++) {
      const gross = rand() < 0.2;
      const r = gross ? 5.5 + rand() * 3.5 : 1.8 + rand() * 2.2;
      drops.push({ x: rand() * W, y: rand() * H * 0.95, r, t0: rand() * ANFANG_DAUER, lauf: false, start: 0, strecke: 0, tempo: 0, wob: rand() * 6, sy: 0, fertig: false });
    }
    drops.sort((a, b) => b.r - a.r).slice(0, 8).forEach((d) => {
      d.lauf = true;
      d.r = Math.max(d.r, 5);
      d.t0 = rand() * ANFANG_DAUER * 0.6;
      d.start = d.t0 + 1 + rand() * 2;
      d.strecke = 60 + rand() * 140;
      d.tempo = 14 + rand() * 14;
      d.sy = d.y;
    });

    const zeichne = (d: Tropfen, a: number) => {
      const r = d.r, rx = r * 0.92, ry = r * 1.08;
      x.save();
      x.globalAlpha = a;
      x.fillStyle = "rgba(0,0,0,0.3)";
      x.beginPath(); x.ellipse(d.x + r * 0.18, d.y + r * 0.28, rx, ry, 0, 0, 6.3); x.fill();
      x.beginPath(); x.ellipse(d.x, d.y, rx, ry, 0, 0, 6.3); x.clip();
      const s = r * 3.2;
      x.save();
      x.translate(d.x, d.y);
      x.scale(-1, -1);
      x.globalAlpha = a * 0.95;
      x.drawImage(sky, (d.x - s) * dpr, (d.y - s) * dpr, s * 2 * dpr, s * 2 * dpr, -rx, -ry, rx * 2, ry * 2);
      x.restore();
      x.globalAlpha = a;
      let gr = x.createRadialGradient(d.x - rx * 0.3, d.y - ry * 0.35, r * 0.1, d.x + rx * 0.1, d.y + ry * 0.1, r * 1.3);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(0.6, "rgba(8,10,14,0.12)");
      gr.addColorStop(1, "rgba(8,10,14,0.5)");
      x.fillStyle = gr;
      x.fillRect(d.x - r * 2, d.y - r * 2, r * 4, r * 4);
      gr = x.createLinearGradient(d.x, d.y + ry * 0.2, d.x, d.y + ry);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(1, "rgba(220,232,245,0.5)");
      x.fillStyle = gr;
      x.fillRect(d.x - r * 2, d.y, r * 4, r * 2);
      x.restore();
      x.save();
      x.globalAlpha = a;
      x.lineWidth = 0.8;
      x.strokeStyle = "rgba(235,242,250,0.42)";
      x.beginPath(); x.ellipse(d.x, d.y, rx, ry, 0, 0, 6.3); x.stroke();
      x.fillStyle = "rgba(255,255,255,0.95)";
      x.beginPath(); x.ellipse(d.x - rx * 0.38, d.y - ry * 0.4, Math.max(0.8, r * 0.2), Math.max(0.8, r * 0.14), -0.6, 0, 6.3); x.fill();
      x.restore();
    };

    const bild = (t: number) => {
      x.clearRect(0, 0, W, H);
      x.drawImage(spur, 0, 0, W, H);
      for (const d of drops) {
        if (t < d.t0) continue;
        zeichne(d, Math.min(1, (t - d.t0) / 0.6));
      }
    };

    let T = 0;
    const schritt = (dt: number) => {
      T += dt;
      let aktiv = false;
      const neu: Tropfen[] = [];
      for (const d of drops) {
        if (!d.lauf || T < d.start || d.fertig) continue;
        if (d.y - d.sy >= d.strecke) { d.fertig = true; continue; }
        aktiv = true;
        const v = d.tempo * (0.4 + 0.6 * Math.abs(Math.sin(T * 1.3 + d.wob)));
        const ny = d.y + v * dt;
        const nx = d.x + Math.sin(ny / 23 + d.wob) * 0.12;
        // Spur: sehr dezent, ein feiner heller Strich
        tx.strokeStyle = "rgba(205,220,238,0.035)";
        tx.lineWidth = Math.max(0.9, d.r * 0.3);
        tx.beginPath(); tx.moveTo(d.x, d.y); tx.lineTo(nx, ny); tx.stroke();
        if (rand() < 0.03 && d.r > 2.4) neu.push({ x: d.x + (rand() - 0.5) * 3, y: d.y - 3, r: 0.9 + rand() * 0.9, t0: T, lauf: false, start: 0, strecke: 0, tempo: 0, wob: 0, sy: 0, fertig: true });
        d.x = nx; d.y = ny; d.r = Math.max(d.r - dt * 0.04, 3.5);
      }
      drops.push(...neu);
      return aktiv || T < ANFANG_DAUER + 1.5;
    };

    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    if (still) {
      let guard = 0;
      while (schritt(0.05) && guard++ < 4000);
      bild(99);
    } else {
      let last: number | null = null;
      const f = (ts: number) => {
        if (last === null) last = ts;
        const dt = Math.min(0.05, (ts - last) / 1000);
        last = ts;
        const weiter = schritt(dt);
        bild(T);
        if (weiter) raf = requestAnimationFrame(f);
        else bild(99);
      };
      raf = requestAnimationFrame(f);
    }
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} className="wb-tropfen" aria-hidden="true" />;
}
