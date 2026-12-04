"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl from "@/components/ui/ChipWahl";
import { useBibliothek, sucheTreffer, geraetText, type Uebung } from "@/lib/uebungen";
import { GERAETE, MUSKELN } from "@/lib/uebungenKatalog";

const norm = (s: string) => s.trim().toLowerCase();

// Auswahlliste aus der Bibliothek: Suche, Filter Gerät und Muskelgruppe, zuletzt benutzte oben, eigene Übung als Option
export default function UebungsAuswahl({ open, vorhanden, onWahl, onEigene, onClose }: {
  open: boolean;
  vorhanden: string[];
  onWahl: (u: Uebung) => void;
  onEigene: (name: string) => void;
  onClose: () => void;
}) {
  const { liste } = useBibliothek();
  const [q, setQ] = useState("");
  const [geraet, setGeraet] = useState<string | null>(null);
  const [muskel, setMuskel] = useState<string | null>(null);
  const [zuletzt, setZuletzt] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    const sb = supabase();
    if (!sb) return;
    (async () => {
      const { data } = await sb.from("workout_sets").select("exercise").not("done_at", "is", null).order("done_at", { ascending: false }).limit(300);
      const namen: string[] = [];
      for (const r of (data ?? []) as { exercise: string }[]) if (!namen.includes(r.exercise)) namen.push(r.exercise);
      setZuletzt(namen);
    })();
  }, [open]);

  const frei = useMemo(() => liste.filter((u) => !u.ausgeblendet && !vorhanden.some((v) => norm(v) === norm(u.name))), [liste, vorhanden]);
  const gefiltert = useMemo(
    () => frei.filter((u) => sucheTreffer(u, q) && (!geraet || u.geraet === geraet) && (!muskel || u.muskeln.includes(muskel))),
    [frei, q, geraet, muskel],
  );
  const ohneFilter = !q.trim() && !geraet && !muskel;
  const rang = (u: Uebung) => { const i = zuletzt.findIndex((n) => norm(n) === norm(u.name)); return i < 0 ? 9999 : i; };
  const obenListe = ohneFilter ? gefiltert.filter((u) => rang(u) < 9999).sort((a, b) => rang(a) - rang(b)).slice(0, 6) : [];
  const rest = gefiltert
    .filter((u) => !obenListe.includes(u))
    .sort((a, b) => Number(b.favorit) - Number(a.favorit) || rang(a) - rang(b) || a.name.localeCompare(b.name, "de"));

  const zeile = (u: Uebung) => (
    <button key={u.key} type="button" className="kraft-wahl-zeile" onClick={() => { onWahl(u); onClose(); }}>
      <span className="kraft-wahl-name">{u.favorit ? "★ " : ""}{u.name}</span>
      <span className="meta">{geraetText(u)}{u.muskeln.length ? ` · ${u.muskeln.map((m) => MUSKELN[m] ?? m).join(", ")}` : ""}</span>
    </button>
  );

  const eigenName = q.trim();
  const eigenMoeglich = eigenName.length > 1 && !liste.some((u) => norm(u.name) === norm(eigenName));

  return (
    <EditSheet title="Übung wählen" open={open} onClose={onClose} instant>
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen" aria-label="Übung suchen" />
      <div className="kraft-filter">
        <ChipWahl label="Gerät" optionen={GERAETE.map((g) => ({ key: g.key, label: g.label }))} gewaehlt={geraet ? [geraet] : []} onChange={(g) => setGeraet(g[0] ?? null)} />
        <ChipWahl label="Muskelgruppe" optionen={Object.entries(MUSKELN).filter(([k]) => k !== "ganz").map(([k, l]) => ({ key: k, label: l }))} gewaehlt={muskel ? [muskel] : []} onChange={(g) => setMuskel(g[0] ?? null)} />
      </div>
      <div className="kraft-wahl-liste">
        {obenListe.length > 0 && (<><span className="eyebrow">Zuletzt benutzt</span>{obenListe.map(zeile)}<span className="eyebrow">Alle Übungen</span></>)}
        {rest.map(zeile)}
        {gefiltert.length === 0 && <span className="meta">Keine Treffer.</span>}
      </div>
      {eigenMoeglich && (
        <button type="button" className="btn btn-soft" onClick={() => { onEigene(eigenName); setQ(""); onClose(); }}>„{eigenName}“ als eigene Übung hinzufügen</button>
      )}
    </EditSheet>
  );
}
