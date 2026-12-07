import type { Metadata } from "next";
import KalenderView from "@/components/settings/KalenderView";

export const metadata: Metadata = { title: "Kalender · Health Coach" };

export default function Page() {
  return <KalenderView />;
}
