"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import WertKopf from "@/components/ui/WertKopf";
import { detailBlaetter } from "@/lib/detailBlaetter";
import type { Tone } from "@/components/charts/scale";
import type { Data } from "@/lib/insights";
import type { DetailKey } from "@/lib/heuteDetails";

// Kopf der Detailseiten (Vorlage Detailseiten): große Zahl mit Wort, darunter die letzten Tage als Säulen und optional eine Zeile mit Stand oder Ziel.
export default function DetailKopf({ k, day, data, tone, value, center, caption, label, meta }: { k: DetailKey; day: string; data: Data; tone: Tone; value: number; center: string; caption: string; label: string; meta?: string }) {
  const router = useRouter();
  return (
    <div className="detail-hero">
      <WertKopf tone={tone} blaetter={detailBlaetter(k, day, data)} gewaehlt={day} value={value} center={center} caption={caption} label={label} onPick={(d) => router.replace(`/wert/${k}?tag=${d}`, { scroll: false })} />
      {meta && <p className="gauge-meta detail-center">{meta}</p>}
    </div>
  );
}

// Datum mit ‹ › unter dem Titel (wie auf Heute)
export function DetailTag({ k, day, today, label }: { k: DetailKey; day: string; today: string; label: string }) {
  const shift = (n: number) => {
    const d = new Date(day + "T12:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const next = shift(1);
  const href = (d: string) => `/wert/${k}${d === today ? "" : `?tag=${d}`}`;
  return (
    <div className="detail-day-nav">
      <Link href={href(shift(-1))} replace scroll={false} className="detail-day-step" aria-label="Vorheriger Tag">‹</Link>
      <span className="detail-day">{label}</span>
      {next <= today ? <Link href={href(next)} replace scroll={false} className="detail-day-step" aria-label="Nächster Tag">›</Link> : <span className="detail-day-step" aria-hidden="true" />}
    </div>
  );
}
