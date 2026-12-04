import type { Metadata } from "next";
import CoachSettings from "@/components/settings/CoachSettings";

export const metadata: Metadata = { title: "Coach · Health Coach" };

export default function Page() {
  return <CoachSettings />;
}
