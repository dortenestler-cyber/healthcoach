"use client";

import { useRef } from "react";
import type { Wetter } from "@/lib/wetter";
import RegenTropfen from "@/components/RegenTropfen";

// Weicher, realistischer Wetter-Hintergrund hinter der ganzen App (einmal in AuthGate, siehe Himmel.tsx).
// Animiert (Wolkenzug, Regentropfen, Blitz, Sonnenpuls) nur auf Heute, sonst steht dieselbe Szene still.
// Zwei Wolkenschichten aus vorab erzeugten Texturen (public/wetter) ziehen sehr langsam; Himmel, Regen, Schnee, Sterne und Sonne stehen in globals.css.
// Liegt das Wetter schon vor, wenn die Seite öffnet, steht der Hintergrund sofort da; nur beim allerersten Laden blendet er ein.
const MIT_NACHT = ["klar", "wolkig"]; // nur diese haben eigene Nacht-Texturen, die übrigen werden nachts abgedunkelt
const OHNE_ZWEITE = ["nacht-klar"]; // nur eine Schicht

export default function WetterHintergrund({ wetter, animiert = false }: { wetter: Wetter | null; animiert?: boolean }) {
  const sofort = useRef(wetter !== null).current;
  if (!wetter) return null;
  const name = wetter.nacht && MIT_NACHT.includes(wetter.art) ? `nacht-${wetter.art}` : wetter.art;
  return (
    <div className="wetter-bg" data-art={wetter.art} data-nacht={wetter.nacht ? "ja" : "nein"} data-sofort={sofort ? "ja" : undefined} data-animiert={animiert ? "ja" : undefined} aria-hidden="true">
      <span className="wb-gestirn" />
      <span className="wb-w wb-w1" style={{ backgroundImage: `url(/wetter/${name}-1.webp)` }} />
      {!OHNE_ZWEITE.includes(name) && <span className="wb-w wb-w2" style={{ backgroundImage: `url(/wetter/${name}-2.webp)` }} />}
      <span className="wb-fx" />
      {animiert && wetter.art === "regen" && <RegenTropfen />}
    </div>
  );
}
