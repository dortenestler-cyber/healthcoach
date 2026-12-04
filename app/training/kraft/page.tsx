import type { Metadata } from "next";
import KraftView from "@/components/training/KraftView";

export const metadata: Metadata = { title: "Krafttraining · Training · Health Coach" };

export default function Page() {
  return <KraftView />;
}
