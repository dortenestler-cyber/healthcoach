"use client";

import { usePathname } from "next/navigation";
import WetterHintergrund from "@/components/WetterHintergrund";
import { useWetter } from "@/lib/wetter";

// Der Wetterhimmel steht einmal hinter der ganzen App und bleibt beim Seitenwechsel stehen.
// Nur auf Heute läuft die Animation, überall sonst steht dieselbe Szene still.
export default function Himmel() {
  const wetter = useWetter(true);
  const pfad = usePathname();
  const animiert = pfad === "/";
  // Beim Loggen im Studio: ruhiger dunkler Hintergrund ohne Wetterszene, gut lesbar
  if (pfad.startsWith("/training/kraft") || pfad.startsWith("/training/fokus")) return null;
  return <WetterHintergrund key={animiert ? "an" : "still"} wetter={wetter} animiert={animiert} />;
}
