"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import PageHead from "@/components/PageHead";
import CalendarSection from "@/components/training/CalendarSection";
import type { Ebene } from "@/components/kalender/Monatskalender";
import { loadInsightData } from "@/lib/insightData";
import { useRefresh } from "@/lib/refresh";
import type { Data } from "@/lib/insights";
import type { Von } from "@/lib/kalender";
import Icon from "@/components/ui/Icon";

// Zentraler Kalender, Teil von Heute (Adresse /?kalender=1, Konzept app-schlank Abschnitt 12 a). Kein eigener Navigationspunkt:
// Er öffnet sich über das Datum auf Heute und über das Kalender-Symbol im Kopf jedes Bereichs.
// Jeder Einstieg bringt seine Ebenen mit und merkt sich die Wahl für sich (Logbuch 25.11.).

const ZURUECK: Record<Von, [string, string]> = {
  heute: ["/", "Heute"],
  tagebuch: ["/tagebuch", "Tagebuch"],
  training: ["/training", "Training"],
  zyklus: ["/zyklus", "Zyklus"],
  gesundheit: ["/gesundheit", "Gesundheit"],
};
// Feste Zeichen: Zyklus und Training (Konzept kalender-neu). Rückblick steht im Tagesblatt.
const FEST: Ebene[] = ["zyklus", "training"];

export default function KalenderView({ von, tag }: { von: Von; tag?: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    loadInsightData()
      .then(setData)
      .catch((e) => setError("Daten konnten nicht geladen werden: " + (e instanceof Error ? e.message : String(e))));
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useRefresh(load);

  const [href, wort] = ZURUECK[von];
  return (
    <>
      <Link href={href} className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> {wort}</Link>
      <PageHead title="Kalender" tone="training" />
      {error && <p className="alert" role="alert">{error}</p>}
      <CalendarSection
        key={von}
        data={data}
        ebenen={FEST}
        start={FEST}
        merken="zentral"
        vorschau
        tag={tag}
        kompakt
        zeitraum
        onChanged={load}
      />
    </>
  );
}
