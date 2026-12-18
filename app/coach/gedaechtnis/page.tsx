import type { Metadata } from "next";
import CoachGedaechtnisView from "@/components/CoachGedaechtnisView";

export const metadata: Metadata = { title: "Gedächtnis des Coachs · Health Coach" };

export default function CoachGedaechtnisPage() {
  return <CoachGedaechtnisView />;
}
