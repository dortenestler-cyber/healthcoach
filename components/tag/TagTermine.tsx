"use client";

// Eigene Termine eines Tages (Konzept kalender-neu): Arzt, Reise, Blutabnahme. Ohne Migration bleibt der Block leer und ohne Knopf.
import { useCallback, useEffect, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import { supabase } from "@/lib/supabase";
import { ladeTermine, terminZeit, type Termin } from "@/lib/kalenderTermine";

export default function TagTermine({ day, onChanged }: { day: string; onChanged: () => void }) {
  const [liste, setListe] = useState<Termin[]>([]);
  const [offen, setOffen] = useState<Termin | "neu" | null>(null);
  const [titel, setTitel] = useState("");
  const [zeit, setZeit] = useState("");
  const [fehler, setFehler] = useState("");
  const [busy, setBusy] = useState(false);

  const lade = useCallback(async () => {
    const sb = supabase();
    if (sb) setListe(await ladeTermine(sb, day, day));
  }, [day]);
  useEffect(() => {
    lade();
  }, [lade]);

  const oeffne = (t: Termin | "neu") => {
    setOffen(t);
    setTitel(t === "neu" ? "" : t.titel);
    setZeit(t === "neu" ? "" : (t.time ?? ""));
    setFehler("");
  };
  const fertig = () => {
    setOffen(null);
    lade();
    onChanged();
  };
  const speichern = async () => {
    const sb = supabase();
    if (!sb || !offen || !titel.trim()) return;
    setBusy(true);
    const felder = { titel: titel.trim().slice(0, 80), time: zeit || null };
    const { error } = offen === "neu" ? await sb.from("kalender_termine").insert({ day, ...felder }) : await sb.from("kalender_termine").update(felder).eq("id", offen.id);
    setBusy(false);
    if (error) return setFehler("Das hat nicht geklappt: " + error.message);
    fertig();
  };
  const loeschen = async () => {
    const sb = supabase();
    if (!sb || !offen || offen === "neu") return;
    const { error } = await sb.from("kalender_termine").delete().eq("id", offen.id);
    if (error) return setFehler("Das hat nicht geklappt: " + error.message);
    fertig();
  };

  return (
    <div className="tag-sec">
      <span className="eyebrow">Termine</span>
      {liste.map((t) => (
        <button key={t.id} type="button" className="tag-termin btn-row" onClick={() => oeffne(t)} aria-label={`${t.titel}, ${terminZeit(t)}, bearbeiten`}>
          <span className="tag-termin-t">
            <b>{t.titel}</b>
            <span>{terminZeit(t)}</span>
          </span>
        </button>
      ))}
      <button type="button" className="btn btn-soft" onClick={() => oeffne("neu")}>Termin hinzufügen</button>
      <EditSheet
        title={offen === "neu" ? "Neuer Termin" : "Termin"}
        open={offen !== null}
        onClose={() => setOffen(null)}
        onSave={speichern}
        onDelete={offen && offen !== "neu" ? loeschen : undefined}
        deleteQuestion="Diesen Termin löschen?"
        canSave={!!titel.trim()}
        saving={busy}
        error={fehler}
      >
        <label className="field">
          <span className="eyebrow">Titel</span>
          <input className="input" value={titel} maxLength={80} onChange={(e) => setTitel(e.target.value)} />
        </label>
        <label className="field">
          <span className="eyebrow">Uhrzeit</span>
          <input className="input" type="time" value={zeit} onChange={(e) => setZeit(e.target.value)} aria-label="Uhrzeit" />
        </label>
      </EditSheet>
    </div>
  );
}
