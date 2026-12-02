import type { Metadata } from "next";
import SchnellView from "@/components/settings/SchnellView";

export const metadata: Metadata = { title: "Schnellaktionen · Health Coach" };

export default function Page() {
  return <SchnellView />;
}
