"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import PageHead from "@/components/PageHead";
import ChipWahl from "@/components/ui/ChipWahl";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { UebungsMini, UebungsPaar, type Beschr } from "@/components/training/kraft/UebungsBild";
import { geraetText, sucheTreffer, useBibliothek, type Uebung } from "@/lib/uebungen";
import { GERAETE, MUSKELN } from "@/lib/uebungenKatalog";

const beschr = (u: Uebung): Beschr => ({ name: u.name, bild: u.bild, muskeln: u.muskeln, geraet: u.geraet });
const SEITE = 60;

// Übungsbibliothek: Startauswahl plus eigene Übungen, Suche, Filter, Favoriten, Ausblenden.
export default function UebungenView() {
  const { liste, fehler, aendern, anlegen, loeschen } = useBibliothek();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("alle");
  const [muskel, setMuskel] = useState<string | null>(null);
  const [aus, setAus] = useState(false);
  const [mehr, setMehr] = useState(SEITE);
  const [offen, setOffen] = useState<string | null>(null); // key
  const [bearbeiten, setBearbeiten] = useState<Uebung | "neu" | null>(null);

  const treffer = useMemo(
    () =>
      liste
        .filter((u) => (aus ? true : !u.ausgeblendet))
        .filter((u) => (filter === "alle" ? true : filter === "favoriten" ? u.favorit : filter === "eigen" ? u.eigen : filter === "karate" ? !!u.karate : u.geraet === filter))
        .filter((u) => !muskel || u.muskeln.includes(muskel))
        .filter((u) => sucheTreffer(u, q))
        .sort((a, b) => Number(b.favorit) - Number(a.favorit) || a.name.localeCompare(b.name, "de")),
    [liste, q, filter, muskel, aus],
  );
  const gewaehlt = liste.find((u) => u.key === offen) ?? null;
  const nAus = liste.filter((u) => u.ausgeblendet).length;

  return (
    <>
      <Link href="/training/kraft" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Krafttraining</Link>
      <PageHead title="Übungen" tone="training" kalender="training" />
      {fehler && <p className="alert" role="alert">{fehler}</p>}

      <section className="card">
        <div className="uebung-suche">
          <Icon name="suche" size={18} />
          <input className="input" type="search" placeholder="Übung suchen" aria-label="Übung suchen" value={q} onChange={(e) => { setQ(e.target.value); setMehr(SEITE); }} />
        </div>
        <ChipWahl label="Gerät" optionen={[{ key: "alle", label: "Alle" }, { key: "favoriten", label: "Favoriten" }, { key: "karate", label: "Karate" }, ...GERAETE.map((g) => ({ key: g.key, label: g.label })), { key: "eigen", label: "Eigene" }]} gewaehlt={[filter]} onChange={(g) => { setFilter(g[0] ?? "alle"); setMehr(SEITE); }} />
        <ChipWahl label="Muskelgruppe" optionen={Object.entries(MUSKELN).filter(([k]) => k !== "ganz").map(([k, l]) => ({ key: k, label: l }))} gewaehlt={muskel ? [muskel] : []} onChange={(g) => { setMuskel(g[0] ?? null); setMehr(SEITE); }} />
      </section>

      <button type="button" className="btn btn-dark" onClick={() => setBearbeiten("neu")}>Eigene Übung anlegen</button>

      <section className="card" aria-label="Übungen">
        <div className="card-row">
          <h2>{treffer.length} {treffer.length === 1 ? "Übung" : "Übungen"}</h2>
          {nAus > 0 && <button type="button" className="btn btn-link" onClick={() => setAus(!aus)}>{aus ? "Ausgeblendete verbergen" : `Ausgeblendete zeigen (${nAus})`}</button>}
        </div>
        {treffer.length === 0 && <p className="meta">Keine Übung gefunden.</p>}
        {treffer.slice(0, mehr).map((u) => (
          <div key={u.key} className="uebung-zeile">
            <UebungsMini b={beschr(u)} onClick={() => setOffen(u.key)} />
            <button type="button" className="uebung-text" onClick={() => setOffen(u.key)}>
              <span className="row-strong">{u.name}{u.ausgeblendet ? " (ausgeblendet)" : ""}</span>
              <span className="meta">{geraetText(u)}{filter === "karate" && u.karate ? ` · ${u.karate}` : ""} · {u.muskeln.map((m) => MUSKELN[m] ?? m).join(", ") || "ohne Muskelgruppe"}</span>
            </button>
            <button type="button" className={u.favorit ? "uebung-stern an" : "uebung-stern"} aria-pressed={u.favorit} aria-label={`${u.name} als Favorit`} onClick={() => aendern(u, { favorit: !u.favorit })}>
              <Icon name="stern" size={20} />
            </button>
          </div>
        ))}
        {treffer.length > mehr && <button type="button" className="btn btn-quiet" onClick={() => setMehr(mehr + SEITE)}>Mehr anzeigen</button>}
      </section>

      <EditSheet title={gewaehlt?.name ?? ""} open={!!gewaehlt} onClose={() => setOffen(null)} instant>
        {gewaehlt && (
          <>
            <span className="meta">{geraetText(gewaehlt)}{gewaehlt.karate ? ` · Karate: ${gewaehlt.karate}` : ""}</span>
            <UebungsPaar b={beschr(gewaehlt)} />
            <label className="meta">Notiz
              <textarea className="input" rows={2} defaultValue={gewaehlt.notiz} aria-label="Notiz" onBlur={(e) => { if (e.target.value !== gewaehlt.notiz) aendern(gewaehlt, { notiz: e.target.value }); }} />
            </label>
            <div className="chips">
              <button type="button" className="pill" aria-pressed={gewaehlt.favorit} onClick={() => aendern(gewaehlt, { favorit: !gewaehlt.favorit })}>Favorit</button>
              <button type="button" className="pill" aria-pressed={gewaehlt.ausgeblendet} onClick={() => aendern(gewaehlt, { ausgeblendet: !gewaehlt.ausgeblendet })}>Ausgeblendet</button>
              {gewaehlt.eigen && <button type="button" className="pill" onClick={() => { setOffen(null); setBearbeiten(gewaehlt); }}>Bearbeiten</button>}
            </div>
          </>
        )}
      </EditSheet>

      <EigeneUebung
        u={bearbeiten}
        onClose={() => setBearbeiten(null)}
        onSave={async (e) => {
          if (bearbeiten && bearbeiten !== "neu") await aendern(bearbeiten, { name: e.name, geraet: e.geraet, muskeln: e.muskeln, notiz: e.notiz });
          else await anlegen(e);
          setBearbeiten(null);
        }}
        onDelete={bearbeiten && bearbeiten !== "neu" ? async () => { await loeschen(bearbeiten); setBearbeiten(null); } : undefined}
      />
    </>
  );
}

function EigeneUebung({ u, onClose, onSave, onDelete }: { u: Uebung | "neu" | null; onClose: () => void; onSave: (e: { name: string; geraet: string; muskeln: string[]; notiz: string }) => void; onDelete?: () => void }) {
  const start = u && u !== "neu" ? u : null;
  // Zustand bei jedem Öffnen neu: key am Blatt
  return <EigeneInhalt key={start?.key ?? (u ? "neu" : "zu")} start={start} offen={!!u} onClose={onClose} onSave={onSave} onDelete={onDelete} />;
}

function EigeneInhalt({ start, offen, onClose, onSave, onDelete }: { start: Uebung | null; offen: boolean; onClose: () => void; onSave: (e: { name: string; geraet: string; muskeln: string[]; notiz: string }) => void; onDelete?: () => void }) {
  const [name, setName] = useState(start?.name ?? "");
  const [geraet, setGeraet] = useState(start?.geraet ?? "kettlebell");
  const [muskeln, setMuskeln] = useState<string[]>(start?.muskeln ?? []);
  const [notiz, setNotiz] = useState(start?.notiz ?? "");
  return (
    <EditSheet title={start ? "Übung bearbeiten" : "Eigene Übung"} open={offen} onClose={onClose} onSave={() => onSave({ name, geraet, muskeln, notiz })} canSave={name.trim().length > 0} saveLabel={start ? "Speichern" : "Hinzufügen"} onDelete={onDelete} deleteQuestion="Diese Übung löschen?">
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" aria-label="Name der Übung" />
      <span className="eyebrow">Gerät</span>
      <ChipWahl label="Gerät" optionen={[...GERAETE.map((g) => ({ key: g.key, label: g.label })), { key: "sonstiges", label: "Sonstiges" }]} gewaehlt={[geraet]} onChange={(g) => g[0] && setGeraet(g[0])} />
      <span className="eyebrow">Muskelgruppen</span>
      <ChipWahl mehrfach label="Muskelgruppen" optionen={Object.entries(MUSKELN).map(([k, l]) => ({ key: k, label: l }))} gewaehlt={muskeln} onChange={setMuskeln} />
      <textarea className="input" rows={2} value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="Notiz (optional)" aria-label="Notiz" />
    </EditSheet>
  );
}
