import type { Metadata } from "next";
import MitteilungenView from "@/components/settings/MitteilungenView";

export const metadata: Metadata = { title: "Mitteilungen · Health Coach" };

export default function Page() {
  return <MitteilungenView />;
}
