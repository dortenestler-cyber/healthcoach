"use client";

import { useRef } from "react";
import type { Wetter } from "@/lib/wetter";

// Weicher Wetter-Hintergrund hinter dem Seitenkopf (Heute, Training, Zyklus, Gesundheit, Tagebuch).
// Liegt das Wetter schon vor, wenn die Seite öffnet, steht der Hintergrund sofort da; nur beim allerersten Laden blendet er ein.
export default function WetterHintergrund({ wetter }: { wetter: Wetter | null }) {
  const sofort = useRef(wetter !== null).current;
  if (!wetter) return null;
  return (
    <div className="wetter-bg" data-art={wetter.art} data-nacht={wetter.nacht ? "ja" : "nein"} data-sofort={sofort ? "ja" : undefined} aria-hidden="true">
      <i /><i /><i />
    </div>
  );
}
