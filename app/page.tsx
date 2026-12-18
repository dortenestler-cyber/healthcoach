import HeuteView from "@/components/HeuteView";
import KalenderView from "@/components/kalender/KalenderView";
import { istVon } from "@/lib/kalender";

// Heute. Mit ?kalender=1 öffnet sich an derselben Stelle der Kalender (von = Einstieg, tag = gewählter Tag).
export default async function HeutePage({ searchParams }: { searchParams: Promise<{ kalender?: string; von?: string; tag?: string }> }) {
  const { kalender, von, tag } = await searchParams;
  if (kalender) return <KalenderView von={istVon(von) ? von : "heute"} tag={tag} />;
  return <HeuteView />;
}
