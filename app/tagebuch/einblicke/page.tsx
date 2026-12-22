import type { Metadata } from "next";
import EinblickeView from "@/components/journal/EinblickeView";

export const metadata: Metadata = { title: "Einblicke · Health Coach" };

export default function EinblickePage() {
  return <EinblickeView />;
}
