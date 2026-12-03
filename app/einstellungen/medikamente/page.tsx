import type { Metadata } from "next";
import MedsView from "@/components/settings/MedsView";

export const metadata: Metadata = { title: "Medikamente & Supplements · Health Coach" };

export default function Page() {
  return <MedsView />;
}
