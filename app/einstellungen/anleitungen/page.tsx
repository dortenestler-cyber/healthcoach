import type { Metadata } from "next";
import AnleitungenView from "@/components/settings/AnleitungenView";

export const metadata: Metadata = { title: "Anleitungen · Health Coach" };

export default function Page() {
  return <AnleitungenView />;
}
