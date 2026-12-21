"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import TwoCol from "@/components/ui/TwoCol";
import PageHead from "@/components/PageHead";
import { useFeatures, type Feature } from "@/lib/prefs";
import MedsSection from "@/components/gesundheit/MedsSection";
import IllnessSection from "@/components/gesundheit/IllnessSection";
import InjurySection from "@/components/gesundheit/InjurySection";
import BodySection from "@/components/gesundheit/BodySection";
import HinweisUrsache from "@/components/gesundheit/HinweisUrsache";
import SymptomKarte from "@/components/zyklus/SymptomKarte";
import OverviewSection from "@/components/gesundheit/OverviewSection";
import KrankUebersicht from "@/components/gesundheit/KrankUebersicht";
import KoerperUebersicht from "@/components/gesundheit/KoerperUebersicht";
import WadenSection from "@/components/gesundheit/WadenSection";

const TABS: [string, string][] = [
  ["ueberblick", "Überblick"],
  ["med", "Medikamente"],
  ["krankverl", "Krank & verletzt"],
  ["koerper", "Körper"],
];

const TAB_FEATURE: Record<string, Feature> = { med: "medikamente" };
// Alte Links (?t=krank, ?t=verl) führen in den gemeinsamen Reiter, ?t=waden in Körper
const ALIAS: Record<string, string> = { krank: "krankverl", verl: "krankverl", waden: "koerper" };

export default function GesundheitView({ initial }: { initial: string }) {
  const start = ALIAS[initial] ?? initial;
  const [tab, setTab] = useState(TABS.some(([k]) => k === start) ? start : "ueberblick");
  // Links innerhalb der Seite (z. B. aus dem Überblick) wechseln den Reiter
  useEffect(() => {
    if (TABS.some(([k]) => k === start)) setTab(start);
  }, [start]);
  const feat = useFeatures();
  const tabs = TABS.filter(([k]) => (k === "krankverl" ? feat.krankheit || feat.verletzung : !TAB_FEATURE[k] || feat[TAB_FEATURE[k]]));
  const shown = tabs.some(([k]) => k === tab) ? tab : tabs[0][0];
  return (
    <>
      {shown !== "ueberblick" && (
        <Link href="/gesundheit" className="back-link">
          <Icon name="zurueck" size={16} /> Gesundheit
        </Link>
      )}
      <PageHead title={shown === "ueberblick" ? "Gesundheit" : tabs.find(([k]) => k === shown)![1]} tone="gesundheit" kalender="gesundheit" />
      {shown === "ueberblick" && <HinweisUrsache />}
      {shown === "ueberblick" && feat.zyklus && <SymptomKarte />}
      {shown === "ueberblick" && <OverviewSection kompakt={feat.zyklus} />}
      {shown === "med" && <MedsSection />}
      {shown === "krankverl" && <KrankUebersicht />}
      {shown === "krankverl" && (
        <TwoCol left={feat.krankheit ? <IllnessSection /> : null} right={feat.verletzung ? <InjurySection /> : null} />
      )}
      {shown === "koerper" && <KoerperUebersicht />}
      {shown === "koerper" && (
        <TwoCol left={feat.muskeln ? <WadenSection /> : null} right={<BodySection />} />
      )}
    </>
  );
}
