import type { Metadata } from "next";
import GrundschuleView from "@/components/training/karate/GrundschuleView";

export const metadata: Metadata = { title: "Grundschule · Karate · Health Coach" };

export default function Page() {
  return <GrundschuleView />;
}
