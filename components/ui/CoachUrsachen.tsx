"use client";

// Der Coach erklärt Abweichungen und reagiert auf Einträge (Konzept coach-gedaechtnis). Zeigt selbst nichts an:
// legt Hinweise in coach_hinweise ab, das Banner (CoachBanner) zeigt sie. Rechnet in der App, keine KI.
//  1. Morgen: weicht Schlaf, HRV oder Ruhepuls vom Bereich ab und es gibt einen Grund → Hinweis „Warum?“ (einmal je Tag).
//  2. Eintrag: Gewohnheit, Symptom oder Alkohol/Koffein eingetragen und es gibt ein eigenes Muster → kurzer Hinweis.
//  3. Hartes Training heute (aus Garmin) mit eigenem Muster → kurzer Hinweis.
//  4. Gedächtnis: Muster einmal je Tag abgleichen.

import { useCallback, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { loadInsightData } from "@/lib/insightData";
import { loadHabits } from "@/lib/habits";
import { HARD_DAY_PCT, loadPercent, type Data } from "@/lib/insights";
import { HINWEIS_EVENT } from "@/lib/hinweise";
import { REFRESH_EVENT } from "@/lib/refresh";
import { EINTRAG_EVENT, type EintragDetail } from "@/lib/coachEintrag";
import { loadGedaechtnis, musterAbgleichen, stummeSchluessel } from "@/lib/coachGedaechtnis";
import { bannerText, erklaere, reaktionAufEintrag, WERT_KEYS, WERTE } from "@/lib/ursachen";

const GUARD = "hc_coach_ursachen";

async function labelsOf(): Promise<Record<string, string>> {
  const sb = supabase();
  if (!sb) return {};
  try {
    const h = await loadHabits(sb);
    return Object.fromEntries(h.map((x) => [x.key, x.label]));
  } catch {
    return {};
  }
}

// Legt den Hinweis an; ein schon vorhandener Schlüssel bleibt unberührt
async function hinweisAnlegen(h: { schluessel: string; art: string; wichtigkeit: number; titel: string; text: string; ursache: object; stunden: number }): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.from("coach_hinweise").upsert(
    { schluessel: h.schluessel, art: h.art, bereich: "heute", wichtigkeit: h.wichtigkeit, titel: h.titel, text: h.text, ursache: h.ursache, gueltig_bis: new Date(Date.now() + h.stunden * 3600_000).toISOString() },
    { onConflict: "user_id,schluessel", ignoreDuplicates: true },
  );
  if (!error && typeof window !== "undefined") window.dispatchEvent(new Event(HINWEIS_EVENT));
}

export async function morgenPruefen(data: Data, labels: Record<string, string>, stumm: Set<string>, day = isoDay()): Promise<void> {
  if (!data.daily.some((d) => d.day === day)) return; // noch keine Garmin-Werte von heute
  for (const w of WERT_KEYS) {
    const e = erklaere(data, day, w, labels);
    if (!e) continue;
    const g = e.genannt.filter((x) => x.art !== "zyklus" ? !stumm.has(`${x.key}:${w}`) : true);
    if (!g.length) continue;
    const t = bannerText({ ...e, genannt: g });
    const nenn = g.find((x) => x.art !== "zyklus");
    await hinweisAnlegen({
      schluessel: `ursache:${day}`,
      art: "ursache",
      wichtigkeit: 2,
      titel: t.titel,
      text: t.text,
      ursache: { wert: t.titel, link: { href: WERTE[w].seite, label: "Warum?" }, muster: nenn ? `${nenn.key}:${w}` : undefined },
      stunden: 30,
    });
    return; // ein Hinweis je Tag, der wichtigste Wert zuerst (Schlaf, HRV, Ruhepuls)
  }
}

export async function eintragPruefen(data: Data, labels: Record<string, string>, stumm: Set<string>, key: string, day: string): Promise<void> {
  const r = reaktionAufEintrag(data, key, day, labels);
  if (!r || stumm.has(`${key}:${r.wert}`)) return;
  const name = key === "hart" ? "Hartes Training" : key.startsWith("s_") ? (labels[key] ?? "Eintrag") : (labels[key] ?? key);
  await hinweisAnlegen({
    schluessel: `reaktion:${key}:${day}`,
    art: "reaktion",
    wichtigkeit: 3,
    titel: `${name} notiert`,
    text: r.text,
    ursache: { link: { href: WERTE[r.wert].seite, label: "Ansehen" }, muster: `${key}:${r.wert}` },
    stunden: 24,
  });
}

export default function CoachUrsachen() {
  const laeuft = useRef(false);

  const lauf = useCallback(async (eintrag?: EintragDetail) => {
    if (laeuft.current) return;
    laeuft.current = true;
    try {
      const sb = supabase();
      if (!sb) return;
      const day = isoDay();
      const data = await loadInsightData(180);
      if (!data) return;
      const [labels, gedaechtnis] = await Promise.all([labelsOf(), loadGedaechtnis()]);
      const stumm = stummeSchluessel(gedaechtnis, day);
      if (eintrag) {
        await eintragPruefen(data, labels, stumm, eintrag.key, eintrag.day);
        return;
      }
      let stand: Record<string, string> = {};
      try {
        stand = JSON.parse(localStorage.getItem(GUARD) ?? "{}");
      } catch {
        /* ohne Speicher: einmal je Sitzung */
      }
      if (stand.morgen !== day) {
        await morgenPruefen(data, labels, stumm, day);
        if (data.daily.some((d) => d.day === day)) stand.morgen = day;
      }
      if (stand.hart !== day && loadPercent(day, data.daily, data.acts) >= HARD_DAY_PCT) {
        await eintragPruefen(data, labels, stumm, "hart", day);
        stand.hart = day;
      }
      if (stand.muster !== day && gedaechtnis !== null) {
        await musterAbgleichen(data, labels, gedaechtnis);
        stand.muster = day;
      }
      try {
        localStorage.setItem(GUARD, JSON.stringify(stand));
      } catch {
        /* egal */
      }
    } catch {
      /* der Coach bleibt dann still */
    } finally {
      laeuft.current = false;
    }
  }, []);

  useEffect(() => {
    const start = setTimeout(() => lauf(), 2500);
    const onData = () => lauf();
    const onEintrag = (e: Event) => {
      const d = (e as CustomEvent<EintragDetail>).detail;
      if (d?.key) setTimeout(() => lauf(d), 1500); // erst nach dem Speichern
    };
    window.addEventListener(REFRESH_EVENT, onData);
    window.addEventListener(EINTRAG_EVENT, onEintrag);
    return () => {
      clearTimeout(start);
      window.removeEventListener(REFRESH_EVENT, onData);
      window.removeEventListener(EINTRAG_EVENT, onEintrag);
    };
  }, [lauf]);

  return null;
}

