"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ErfassenZeile } from "@/components/ui/Erfassen";
import EditSheet from "@/components/ui/EditSheet";
import { useBlatt } from "@/lib/useBlatt";
import Schrittwahl from "@/components/ui/Schrittwahl";

// Gewicht eines Tages im Tagebuch (Paket C): Zeile mit Wert, Blatt mit Schritt-Wähler (± 0,1 kg), letzter Wert vorbelegt.
// Speichert wie Gesundheit › Körper in body_measurements. Nur Wert und Veränderung zum letzten Eintrag, kein Ziel.
const fmt = (v: number) => v.toFixed(1).replace(".", ",") + " kg";

export default function WeightRow({ day }: { day: string }) {
  const [wert, setWert] = useState<number | null>(null); // Eintrag dieses Tages
  const [zuletzt, setZuletzt] = useState<{ day: string; v: number } | null>(null); // letzter Eintrag vor oder an diesem Tag
  const [open, setOpen] = useState(false);
  const [neu, setNeu] = useState(65);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data, error: e } = await sb.from("body_measurements").select("day, weight_kg").not("weight_kg", "is", null).lte("day", day).order("day", { ascending: false }).limit(2);
    if (e) return setError("Gewicht konnte nicht geladen werden: " + e.message);
    const rows = ((data ?? []) as { day: string; weight_kg: number }[]).map((r) => ({ day: r.day, v: Number(r.weight_kg) }));
    setWert(rows[0]?.day === day ? rows[0].v : null);
    setZuletzt(rows.find((r) => r.day !== day) ?? null);
    setError("");
    setGeladen(true);
  }, [day]);
  useEffect(() => {
    load();
  }, [load]);

  // Startwert: heutiger Eintrag, sonst das zuletzt eingetragene Gewicht (auch wenn es erst nach dem Öffnen geladen ist)
  const angefasst = useRef(false);
  const [geladen, setGeladen] = useState(false);
  const oeffnen = () => {
    angefasst.current = false;
    setNeu(wert ?? zuletzt?.v ?? 65);
    setOpen(true);
  };
  useEffect(() => {
    if (open && geladen && !angefasst.current) setNeu(wert ?? zuletzt?.v ?? 65);
  }, [open, geladen, wert, zuletzt]);
  const speichern = async () => {
    const sb = supabase();
    if (!sb) return;
    setSaving(true);
    const { error: e } = await sb.from("body_measurements").upsert({ day, weight_kg: Math.round(neu * 10) / 10 }, { onConflict: "user_id,day" });
    setSaving(false);
    if (e) return setError("Speichern hat nicht geklappt: " + e.message);
    setError("");
    setOpen(false);
    load();
  };

  useBlatt("gewicht", oeffnen);
  if (!supabase()) return null;

  const diff = wert !== null && zuletzt ? Math.round((wert - zuletzt.v) * 10) / 10 : null;
  const text = wert !== null ? (diff === null ? "Eingetragen" : diff === 0 ? "Gleich wie zuletzt" : `${fmt(Math.abs(diff))} ${diff > 0 ? "mehr" : "weniger"} als zuletzt`) : zuletzt ? `Zuletzt ${fmt(zuletzt.v)}` : "Noch nichts eingetragen";
  return (
    <>
      <ErfassenZeile icon="waage" titel="Gewicht" text={text} wert={wert !== null ? fmt(wert) : undefined} rechts={wert !== null ? "weiter" : "leer"} onClick={oeffnen} />
      <EditSheet title="Gewicht" open={open} onClose={() => setOpen(false)} onSave={speichern} saving={saving} error={error}>
        <Schrittwahl label="Gewicht" value={neu} step={0.1} min={30} max={250} einheit="kg" onChange={(v) => { angefasst.current = true; setNeu(v); }} />
        {zuletzt && <p className="meta">Zuletzt {fmt(zuletzt.v)}</p>}
      </EditSheet>
    </>
  );
}
