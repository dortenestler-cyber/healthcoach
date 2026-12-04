import type { Metadata } from "next";
import GarminView from "@/components/settings/GarminView";

export const metadata: Metadata = { title: "Garmin · Health Coach" };

export default function Page() {
  return <GarminView />;
}
