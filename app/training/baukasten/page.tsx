import type { Metadata } from "next";
import BaukastenView from "@/components/training/baukasten/BaukastenView";

export const metadata: Metadata = { title: "Plan bauen · Training · Health Coach" };

export default function Page() {
  return <BaukastenView />;
}
