import type { Metadata } from "next";
import GetraenkeView from "@/components/getraenke/GetraenkeView";

export const metadata: Metadata = { title: "Getränke · Health Coach" };

export default function Page() {
  return <GetraenkeView />;
}
