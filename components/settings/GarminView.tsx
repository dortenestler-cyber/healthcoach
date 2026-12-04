"use client";

import Link from "next/link";
import PageHead from "@/components/PageHead";
import CheckView from "@/components/settings/CheckView";
import AnleitungenView from "@/components/settings/AnleitungenView";
import UhrView from "@/components/UhrView";

// Garmin: Status, Uhr-Schlüssel und Hilfe bei Fehlern auf einer Seite
export default function GarminView() {
  return (
    <>
      <Link href="/einstellungen" className="back-link">‹ Einstellungen</Link>
      <PageHead title="Garmin" gear={false} />
      <CheckView />
      <h2 className="settings-title">Uhr</h2>
      <UhrView embedded />
      <AnleitungenView />
    </>
  );
}
