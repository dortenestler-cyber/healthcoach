"use client";

// Übungsbibliothek: Startauswahl (Code) + eigene Übungen und Änderungen (Tabelle exercises) zusammengeführt.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { GERAET_LABEL, KATALOG, type Geraet } from "@/lib/uebungenKatalog";

export type Uebung = {
  key: string; // Katalog-Schlüssel oder `eigen-<id>`
  id: string | null; // Zeile in exercises (bei Startübungen erst nach einer Änderung)
  name: string;
  geraet: string;
  muskeln: string[];
  bild: string | null;
  karate: string | null; // Gruppe der Karate-Kraftübungen
  technik: string | null; // Kombi: Technik der Grundschule (gs.…), sonst null
  favorit: boolean;
  ausgeblendet: boolean;
  notiz: string;
  eigen: boolean;
};

type Zeile = { id: string; key: string | null; name: string; equipment: string; muscles: string[] | null; favorite: boolean; hidden: boolean; note: string | null; technik?: string | null };

export const zusammenfuehren = (zeilen: Zeile[]): Uebung[] => {
  const nachKey = new Map(zeilen.filter((z) => z.key).map((z) => [z.key as string, z]));
  const start: Uebung[] = KATALOG.map((k) => {
    const z = nachKey.get(k.key);
    return { key: k.key, id: z?.id ?? null, name: k.name, geraet: k.geraet, muskeln: k.muskeln, bild: k.bild, karate: k.karate, technik: null, favorit: z?.favorite ?? false, ausgeblendet: z?.hidden ?? false, notiz: z?.note ?? "", eigen: false };
  });
  const eigene: Uebung[] = zeilen.filter((z) => !z.key).map((z) => ({
    key: `eigen-${z.id}`, id: z.id, name: z.name, geraet: z.equipment, muskeln: z.muscles ?? [], bild: null, karate: null, technik: z.technik ?? null, favorit: z.favorite, ausgeblendet: z.hidden, notiz: z.note ?? "", eigen: true,
  }));
  return [...start, ...eigene];
};

// Name für Listen und Pläne: bei gleichem Namen mit anderem Gerät kommt das Gerät in Klammern dazu
export const anzeigeName = (u: Pick<Uebung, "name" | "geraet">, liste: Pick<Uebung, "name" | "geraet" | "ausgeblendet">[]) =>
  liste.some((x) => x.name.toLowerCase() === u.name.toLowerCase() && x.geraet !== u.geraet) ? `${u.name} (${GERAET_LABEL[u.geraet] ?? u.geraet})` : u.name;

export const geraetText = (u: Pick<Uebung, "geraet">) => GERAET_LABEL[u.geraet] ?? u.geraet;

export function useBibliothek() {
  const [liste, setListe] = useState<Uebung[]>(() => zusammenfuehren([]));
  const [fehler, setFehler] = useState("");
  const laden = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    let { data, error } = await sb.from("exercises").select("id, key, name, equipment, muscles, favorite, hidden, note, technik");
    // Ohne Migration 20261216090000 gibt es die Spalte technik nicht: ohne Kombi-Übungen laden
    if (error && error.message.includes("technik")) ({ data, error } = await sb.from("exercises").select("id, key, name, equipment, muscles, favorite, hidden, note"));
    if (error) {
      // Tabelle (noch) nicht da: Startauswahl ohne eigene Änderungen
      setFehler(error.message.includes("exercises") || error.message.includes("column") ? "Eigene Übungen, Favoriten und Ausblenden gehen erst nach der Migration 20261208090000." : error.message);
      return;
    }
    setFehler("");
    setListe(zusammenfuehren((data ?? []) as Zeile[]));
  }, []);
  useEffect(() => { laden(); }, [laden]);

  // Änderung an einer Startübung oder eigenen Übung speichern (Startübung: Zeile bei der ersten Änderung anlegen)
  const aendern = async (u: Uebung, patch: Partial<Pick<Uebung, "favorit" | "ausgeblendet" | "notiz" | "name" | "geraet" | "muskeln" | "technik">>) => {
    const sb = supabase();
    if (!sb) return;
    const neu = { ...u, ...patch };
    const row = { name: neu.name, equipment: neu.geraet, muscles: neu.muskeln, favorite: neu.favorit, hidden: neu.ausgeblendet, note: neu.notiz.trim() || null, ...(u.eigen ? { technik: neu.technik } : {}) };
    setListe((l) => l.map((x) => (x.key === u.key ? neu : x)));
    const { error } = u.id
      ? await sb.from("exercises").update(row).eq("id", u.id)
      : await sb.from("exercises").insert({ ...row, key: u.eigen ? null : u.key });
    if (error) setFehler("Speichern fehlgeschlagen: " + error.message);
    await laden();
  };

  const anlegen = async (e: { name: string; geraet: string; muskeln: string[]; notiz: string; technik?: string | null }) => {
    const sb = supabase();
    if (!sb) return;
    const { error } = await sb.from("exercises").insert({ name: e.name.trim(), equipment: e.geraet, muscles: e.muskeln, note: e.notiz.trim() || null, ...(e.technik ? { technik: e.technik } : {}) });
    if (error) setFehler(error.message.includes("technik") ? "Kombi-Übungen gehen erst nach der Migration 20261216090000." : error.message.includes("duplicate") ? "Diese Übung gibt es mit diesem Gerät schon." : "Speichern fehlgeschlagen: " + error.message);
    await laden();
  };

  const loeschen = async (u: Uebung) => {
    const sb = supabase();
    if (!sb || !u.id || !u.eigen) return;
    await sb.from("exercises").delete().eq("id", u.id);
    await laden();
  };

  return { liste, fehler, aendern, anlegen, loeschen };
}

export const sucheTreffer = (u: Uebung, q: string) => {
  const t = q.trim().toLowerCase();
  return !t || u.name.toLowerCase().includes(t) || geraetText(u).toLowerCase().includes(t);
};

export type { Geraet };
