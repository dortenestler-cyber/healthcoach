"use client";

// Krank oder verletzt (Paket F): Zeile im Tagebuch mit dem Stand, Tipp öffnet Gesundheit › Krank & verletzt zum Eintragen.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ErfassenZeile } from "@/components/ui/Erfassen";
import { ILLNESSES, SPOTS, type Illness, type Injury } from "@/lib/health";

export default function KrankRow() {
  const router = useRouter();
  const [illness, setIllness] = useState<Illness | null>(null);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    (async () => {
      const [il, inj] = await Promise.all([sb.from("illnesses").select("*").is("ended_on", null).limit(1), sb.from("injuries").select("*").is("ended_on", null)]);
      setIllness(((il.data ?? []) as Illness[])[0] ?? null);
      setInjuries((inj.data ?? []) as Injury[]);
    })();
  }, []);
  if (!supabase()) return null;
  const teile = [illness ? ILLNESSES.find((x) => x.key === illness.kind)?.label ?? illness.label : "", ...injuries.map((i) => SPOTS[i.spot]?.label ?? i.spot)].filter(Boolean);
  return (
    <ErfassenZeile
      icon="warnung"
      ton="warnung"
      titel="Krank oder verletzt"
      text={teile.length ? teile.join(", ") : "Nichts eingetragen"}
      rechts={teile.length ? "weiter" : "leer"}
      onClick={() => router.push("/gesundheit?t=krankverl")}
    />
  );
}
