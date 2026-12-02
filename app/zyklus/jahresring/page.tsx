import type { Metadata } from "next";
import Jahresring from "@/components/zyklus/Jahresring";

export const metadata: Metadata = { title: "Jahresring · Zyklus · Health Coach" };

export default function Page() {
  return <Jahresring />;
}
