import type { Metadata } from "next";
import { Suspense } from "react";
import FokusEinheit from "@/components/training/FokusEinheit";

export const metadata: Metadata = { title: "Training läuft · Health Coach" };

export default function Page() {
  return (
    <Suspense>
      <FokusEinheit />
    </Suspense>
  );
}
