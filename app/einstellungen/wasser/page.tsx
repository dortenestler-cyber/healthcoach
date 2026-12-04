import type { Metadata } from "next";
import WaterGoalRows from "@/components/settings/WaterGoalRows";

export const metadata: Metadata = { title: "Wasser & Getränke · Health Coach" };

export default function Page() {
  return <WaterGoalRows />;
}
