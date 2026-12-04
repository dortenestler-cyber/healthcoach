import type { Metadata } from "next";
import UebungenView from "@/components/training/UebungenView";

export const metadata: Metadata = { title: "Übungen · Training · Health Coach" };

export default function Page() {
  return <UebungenView />;
}
