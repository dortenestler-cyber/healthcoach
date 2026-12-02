"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { atFor } from "@/lib/intakes";
import { ErfassenZeile } from "@/components/ui/Erfassen";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";

// Hitzewallungen eines Tages (Paket F): Zeile mit Anzahl, Blatt mit − und +. Zählen und nachtragen. Heute mit Uhrzeit jetzt, an vergangenen Tagen um 12:00.
export default function FlashCounter({ day }: { day: string }) {
  const [rows, setRows] = useState<{ id: string; at: string }[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const from = new Date(day + "T00:00:00");
    const to = new Date(from);
    to.setDate(to.getDate() + 1);
    const { data, error: e } = await sb.from("hot_flashes").select("id, at").gte("at", from.toISOString()).lt("at", to.toISOString()).order("at");
    if (e) setError("Hitzewallungen konnten nicht geladen werden: " + e.message);
    setRows((data ?? []) as { id: string; at: string }[]);
  }, [day]);

  useEffect(() => {
    load();
  }, [load]);

  const sb = supabase();
  if (!sb) return null;
  const add = async () => {
    const { error: e } = await sb.from("hot_flashes").insert({ at: atFor(day, null), source: "app" });
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    load();
  };
  const remove = async () => {
    const last = rows[rows.length - 1];
    if (!last) return;
    const { error: e } = await sb.from("hot_flashes").delete().eq("id", last.id);
    setError(e ? "Das hat nicht geklappt: " + e.message : "");
    load();
  };

  return (
    <>
      <ErfassenZeile icon="sun" ton="zyklus" titel="Hitzewallungen" text={rows.length ? "an diesem Tag" : "Keine"} wert={rows.length ? String(rows.length) : undefined} rechts={rows.length ? "weiter" : "leer"} onClick={() => setOpen(true)} />
      <EditSheet title="Hitzewallungen" open={open} onClose={() => setOpen(false)} instant error={error}>
        <div className="zaehler">
          <button type="button" className="schritt-knopf" disabled={!rows.length} aria-label="Eine Hitzewallung entfernen" onClick={remove}><Icon name="minus" /></button>
          <div className="zaehler-wert"><span className="big-number">{rows.length}</span><span className="meta">an diesem Tag</span></div>
          <button type="button" className="schritt-knopf" aria-label="Eine Hitzewallung eintragen" onClick={add}><Icon name="plus" /></button>
        </div>
      </EditSheet>
    </>
  );
}
