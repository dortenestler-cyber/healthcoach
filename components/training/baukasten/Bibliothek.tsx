"use client";

import { useDraggable } from "@dnd-kit/core";
import { useMemo, useState } from "react";
import ChipWahl from "@/components/ui/ChipWahl";
import Icon from "@/components/ui/Icon";
import type { Baustein } from "@/lib/baukasten";
import { GERAET_LABEL, MUSKELN } from "@/lib/uebungenKatalog";

export type BibEintrag = { key: string; baustein: Baustein; info: string; favorit: boolean; filter: string };

function Karte({ e, onAdd, ziehbar }: { e: BibEintrag; onAdd: (b: Baustein) => void; ziehbar: boolean }) {
  const d = useDraggable({ id: `lib:${e.key}`, data: { typ: "lib", baustein: e.baustein }, disabled: !ziehbar });
  const karate = e.baustein.kind === "karate";
  return (
    <button type="button" ref={d.setNodeRef} {...d.listeners} {...d.attributes} onClick={() => onAdd(e.baustein)} className={`bk-karte${d.isDragging ? " ist-gezogen" : ""}`} aria-label={`${e.baustein.name} hinzufügen`}>
      <span className={`bk-punkt${karate ? " karate" : ""}`} aria-hidden="true">{karate ? "空" : e.baustein.name.slice(0, 1)}</span>
      <span className="bk-karte-text"><b>{e.baustein.name}</b><small>{e.info}</small></span>
      <Icon name="plus" size={18} />
    </button>
  );
}

export type BibVorlage = { id: string; name: string; info: string };

// Vorlage: Tippen öffnet sie in der Einheit, Ziehen legt sie auf einen Tag der Wochenleiste
function VorlagenKarte({ v, onOeffne, ziehbar }: { v: BibVorlage; onOeffne: () => void; ziehbar: boolean }) {
  const d = useDraggable({ id: `v:${v.id}`, data: { typ: "vorlage", name: v.name }, disabled: !ziehbar });
  return (
    <button type="button" ref={d.setNodeRef} {...d.listeners} {...d.attributes} onClick={onOeffne} className={`bk-karte bk-vorlage${d.isDragging ? " ist-gezogen" : ""}`} aria-label={`${v.name} öffnen`}>
      <span className="bk-punkt vorlage" aria-hidden="true">V</span>
      <span className="bk-karte-text"><b>{v.name}</b><small>{v.info}</small></span>
    </button>
  );
}

// Bibliothek links (Computer, iPad quer) oder im Blatt (iPhone, iPad hochkant). Tippen fügt ein, am Computer und iPad auch Ziehen.
export default function Bibliothek({ eintraege, geraete, onAdd, ziehbar, vorlagen = [], onVorlage }: { eintraege: BibEintrag[]; geraete: string[]; onAdd: (b: Baustein) => void; ziehbar: boolean; vorlagen?: BibVorlage[]; onVorlage?: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("alle");
  const [muskel, setMuskel] = useState<string | null>(null);
  const optionen = [{ key: "alle", label: "Alle" }, { key: "favoriten", label: "Favoriten" }, ...geraete.map((g) => ({ key: g, label: GERAET_LABEL[g] ?? g })), { key: "karate", label: "Karate" }];
  const treffer = useMemo(() => {
    const t = q.trim().toLowerCase();
    return eintraege
      .filter((e) => (filter === "alle" ? true : filter === "favoriten" ? e.favorit : e.filter === filter))
      .filter((e) => !muskel || e.baustein.muskeln.includes(muskel))
      .filter((e) => !t || e.baustein.name.toLowerCase().includes(t) || e.info.toLowerCase().includes(t));
  }, [eintraege, q, filter, muskel]);
  const vTreffer = useMemo(() => {
    const t = q.trim().toLowerCase();
    return filter === "alle" && !muskel ? vorlagen.filter((v) => !t || v.name.toLowerCase().includes(t)) : [];
  }, [vorlagen, q, filter, muskel]);
  return (
    <div className="bk-bib">
      <div className="uebung-suche">
        <Icon name="suche" size={18} />
        <input className="input" type="search" placeholder="Übung suchen" aria-label="Übung suchen" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {vTreffer.length > 0 && onVorlage && (
        <div className="bk-liste" aria-label="Vorlagen">
          <h3 className="bk-gruppe">Vorlagen</h3>
          {vTreffer.map((v) => <VorlagenKarte key={v.id} v={v} onOeffne={() => onVorlage(v.id)} ziehbar={ziehbar} />)}
        </div>
      )}
      <ChipWahl label="Art" optionen={optionen} gewaehlt={[filter]} onChange={(k) => setFilter(k[0] ?? "alle")} />
      {filter !== "karate" && <details className="bk-mehr"><summary className="pill">{muskel ? MUSKELN[muskel] : "Muskelgruppe"}</summary><ChipWahl label="Muskelgruppe" optionen={Object.entries(MUSKELN).filter(([k]) => k !== "ganz").map(([k, l]) => ({ key: k, label: l }))} gewaehlt={muskel ? [muskel] : []} onChange={(k) => setMuskel(k[0] ?? null)} /></details>}
      <div className="bk-liste">
        {vTreffer.length > 0 && <h3 className="bk-gruppe">Übungen</h3>}
        {treffer.slice(0, 80).map((e) => <Karte key={e.key} e={e} onAdd={onAdd} ziehbar={ziehbar} />)}
        {treffer.length === 0 && <p className="hint">Nichts gefunden.</p>}
        {treffer.length > 80 && <p className="hint">{treffer.length - 80} weitere, Suche eingrenzen.</p>}
      </div>
    </div>
  );
}
