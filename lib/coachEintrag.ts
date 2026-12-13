"use client";

// Meldung „Etwas wurde eingetragen“ (Gewohnheit, Symptom, Getränk). Der Coach prüft dann, ob es dazu ein eigenes Muster gibt.
// Schlüssel wie in lib/ursachen.ts: Gewohnheit (alkohol, sauna …), s_<Symptom>, hart.

import { isoDay } from "@/lib/dates";

export const EINTRAG_EVENT = "hc-eintrag";
export type EintragDetail = { key: string; day: string };

export function meldeEintrag(key: string, day: string = isoDay()): void {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<EintragDetail>(EINTRAG_EVENT, { detail: { key, day } }));
}
