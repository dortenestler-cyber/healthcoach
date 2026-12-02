import type { Metadata } from "next";
import PlanView from "@/components/training/PlanView";

export const metadata: Metadata = { title: "Trainingsplan · Training · Health Coach" };

export default function Page() {
  return <PlanView />;
}
