import type { Metadata } from "next";
import UebenModus from "@/components/training/karate/UebenModus";

export const metadata: Metadata = { title: "Üben · Karate · Health Coach" };

export default function Page() {
  return <UebenModus />;
}
