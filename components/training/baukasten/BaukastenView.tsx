"use client";

import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, pointerWithin, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragMoveEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PageHead from "@/components/PageHead";
import WochenAnsicht from "@/components/training/baukasten/WochenAnsicht";
import Bibliothek, { type BibEintrag } from "@/components/training/baukasten/Bibliothek";
import ChipWahl from "@/components/ui/ChipWahl";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import Schrittwahl from "@/components/ui/Schrittwahl";
import {
  aendere, ausItems, blockMinuten, dupliziere, einfuegen, entferne, karateBausteine, karateWert, leer, loeseEintrag, minuten, supersatz,
  verschiebeBlock, verschiebeEintrag, zuItems, type Baustein, type Eintrag, type Entwurf,
} from "@/lib/baukasten";
import { gruppenLabels } from "@/lib/kraft";
import { PROGRAMM } from "@/lib/karate/programm";
import { erholung, muskelName, stufe, wirksameSaetze, type EinheitM } from "@/lib/muskeln";
import { ladeEinheiten } from "@/lib/erholungPlan";
import { supabase } from "@/lib/supabase";
import { anzeigeName, geraetText, useBibliothek } from "@/lib/uebungen";
import { daysAgo, isoDay } from "@/lib/dates";

const kollision: CollisionDetection = (args) => {
  const typ = args.active.data.current?.typ;
  const art = (id: unknown) => args.droppableContainers.find((c) => c.id === id)?.data.current?.typ;
  if (typ === "block") return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => c.data.current?.typ === "block") });
  const treffer = pointerWithin(args);
  const items = treffer.filter((t) => art(t.id) === "item");
  if (items.length) return items;
  if (treffer.length) return treffer;
  return closestCenter(args);
};

const infoVon = (x: Eintrag) => (x.kind === "karate" ? (x.art === "kata" ? "Kata" : x.art === "partner" ? "Partnerübung" : "Technik") : [x.geraet ? geraetText({ geraet: x.geraet }) : "", x.muskeln[0] ? muskelName(x.muskeln[0]) : ""].filter(Boolean).join(" · "));

function Wert({ x }: { x: Eintrag }) {
  if (x.kind === "karate") return <span className="bk-werte"><i>{karateWert(x)}</i></span>;
  return <span className="bk-werte"><i>{x.sets} × {x.reps}</i>{x.kg > 0 && <i>{String(x.kg).replace(".", ",")} kg</i>}{x.rest_s > 0 && <i>Pause {x.rest_s} s</i>}</span>;
}

function Zeile({ x, label, ziel, onEdit, onDup, onDel, onLoese }: { x: Eintrag; label: string | null; ziel: boolean; onEdit: () => void; onDup: () => void; onDel: () => void; onLoese: () => void }) {
  const s = useSortable({ id: `item:${x.id}`, data: { typ: "item" } });
  const stil = { transform: CSS.Transform.toString(s.transform), transition: s.transition };
  return (
    <div ref={s.setNodeRef} style={stil} className={`bk-zeile${x.gruppe !== null ? " in-gruppe" : ""}${ziel ? " ist-ziel" : ""}${s.isDragging ? " ist-gezogen" : ""}`}>
      <button type="button" className="bk-griff" aria-label={`${x.name} verschieben`} {...s.attributes} {...s.listeners}>⋮⋮</button>
      <button type="button" className="bk-zeile-text" onClick={onEdit} aria-label={`${x.name} bearbeiten`}>
        {label && <span className="kraft-gruppe-tag"><Icon name="kette" size={14} />{label}</span>}
        <b>{x.name}</b><small>{infoVon(x)}</small>
      </button>
      <Wert x={x} />
      <span className="bk-aktionen">
        {x.gruppe !== null && <button type="button" className="icon-btn" aria-label="Supersatz lösen" onClick={onLoese}><Icon name="kette" size={18} /></button>}
        <button type="button" className="icon-btn" aria-label={`${x.name} duplizieren`} onClick={onDup}><Icon name="plus" size={18} /></button>
        <button type="button" className="icon-btn" aria-label={`${x.name} entfernen`} onClick={onDel}><Icon name="schliessen" size={18} /></button>
      </span>
    </div>
  );
}

function BlockKarte({ id, bkey, name, minutenText, kinder, leerHinweis }: { id: string; bkey: string; name: string; minutenText: string; kinder: React.ReactNode; leerHinweis?: boolean }) {
  const s = useSortable({ id: `block:${id}`, data: { typ: "block" } });
  return (
    <section ref={s.setNodeRef} style={{ transform: CSS.Transform.toString(s.transform), transition: s.transition }} data-block={bkey} className={`bk-block${s.isDragging ? " ist-gezogen" : ""}`} aria-label={name}>
      <div className="bk-block-kopf">
        <button type="button" className="bk-griff" aria-label={`Block ${name} verschieben`} {...s.attributes} {...s.listeners}>⋮⋮</button>
        <b>{name}</b><span>{minutenText}</span>
      </div>
      {kinder}
      {leerHinweis && <div className="bk-ablage">Hierher ziehen</div>}
    </section>
  );
}

function Leiste({ e, liste }: { e: Entwurf; liste: { name: string; geraet: string; muskeln: string[] }[] }) {
  const [einheiten, setEinheiten] = useState<EinheitM[]>([]);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    void ladeEinheiten(sb).then(setEinheiten);
  }, []);
  const min = minuten(e.items);
  const plan = useMemo(() => {
    const refs = e.items.filter((x) => x.kind === "kraft").map((x) => ({ name: x.id, geraet: "", muskeln: x.muskeln }));
    const leicht = new Set(e.bloecke.filter((b) => b.key === "aufwaermen" || b.key === "dehnen").map((b) => b.id));
    const saetze = e.items.filter((x) => x.kind === "kraft" && !leicht.has(x.block)).flatMap((x) => Array.from({ length: x.sets }, () => ({ exercise: x.id, reps: x.reps, rpe: null as number | null })));
    return wirksameSaetze(saetze, refs);
  }, [e.items, e.bloecke]);
  const rest = useMemo(() => erholung(einheiten, liste, Date.now()), [einheiten, liste]);
  const keys = Object.keys(plan).filter((k) => plan[k] >= 1).sort((a, b) => plan[b] - plan[a]);
  const warn = keys.filter((k) => (rest[k] ?? 0) > 0.5);
  return (
    <div className="bk-leiste card" aria-label="Auswertung der Einheit">
      <div className="bk-kpi"><small>Dauer</small><b>{min}<em> min</em></b></div>
      <div className="bk-kpi"><small>Einträge</small><b>{e.items.length}</b></div>
      <div className="bk-kpi bk-kpi-breit">
        <small>Muskelbelastung</small>
        <div className="bk-muskeln">
          {keys.length === 0 && <span className="muted">noch keine Kraftübung</span>}
          {keys.slice(0, 6).map((k) => <span key={k} className="bk-muskel" data-stufe={stufe(plan[k]) > 0.66 ? "hoch" : stufe(plan[k]) > 0.33 ? "mittel" : "leicht"}>{muskelName(k)} {stufe(plan[k]) > 0.66 ? "hoch" : stufe(plan[k]) > 0.33 ? "mittel" : "leicht"}</span>)}
        </div>
        {warn.length > 0 && <p className="bk-warn" role="status">{warn.slice(0, 3).map(muskelName).join(", ")} {warn.length === 1 ? "ist" : "sind"} nach dem letzten Training noch nicht erholt.</p>}
      </div>
    </div>
  );
}

export default function BaukastenView() {
  const { liste } = useBibliothek();
  const [ansicht, setAnsicht] = useState<"einheit" | "woche">("einheit");
  const [e, setE] = useState<Entwurf>(leer());
  const [verlauf, setVerlauf] = useState<Entwurf[]>([]);
  const [vorlageId, setVorlageId] = useState<string | null>(null);
  const [vorlagen, setVorlagen] = useState<{ id: string; name: string; items: unknown }[]>([]);
  const [bibOffen, setBibOffen] = useState(false);
  const [vorlOffen, setVorlOffen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [meldung, setMeldung] = useState("");
  const [aktiv, setAktiv] = useState<{ typ: string; titel: string } | null>(null);
  const [ziel, setZiel] = useState<string | null>(null);
  const zeigerY = useRef<number | null>(null);
  // Zeigerhöhe während des Ziehens (Maus, Touch, Stift), unabhängig vom Scrollen der Spalten
  useEffect(() => {
    if (!aktiv) { zeigerY.current = null; return; }
    const pm = (ev: PointerEvent | MouseEvent) => { zeigerY.current = ev.clientY; };
    const tm = (ev: TouchEvent) => { if (ev.touches[0]) zeigerY.current = ev.touches[0].clientY; };
    window.addEventListener("pointermove", pm);
    window.addEventListener("mousemove", pm);
    window.addEventListener("touchmove", tm, { passive: true });
    return () => { window.removeEventListener("pointermove", pm); window.removeEventListener("mousemove", pm); window.removeEventListener("touchmove", tm); };
  }, [aktiv]);
  const eRef = useRef(e);
  eRef.current = e;

  const aendern = useCallback((f: (x: Entwurf) => Entwurf) => {
    setVerlauf((v) => [...v.slice(-49), eRef.current]);
    setE((x) => f(x));
  }, []);
  const zurueck = () => setVerlauf((v) => { if (!v.length) return v; setE(v[v.length - 1]); return v.slice(0, -1); });

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const bausteine: BibEintrag[] = useMemo(() => {
    const kraft: BibEintrag[] = liste.filter((u) => !u.ausgeblendet).map((u) => ({
      key: `u.${u.key}`, favorit: u.favorit, filter: u.geraet,
      info: [geraetText(u), u.muskeln[0] ? muskelName(u.muskeln[0]) : ""].filter(Boolean).join(" · "),
      baustein: { kind: "kraft", name: anzeigeName(u, liste), geraet: u.geraet, muskeln: u.muskeln, sets: 3, reps: 10, kg: 0, rest_s: 90 },
    }));
    const punkte = PROGRAMM.flatMap((g) => g.punkte);
    const uniq = (gr: string) => Array.from(new Set(punkte.filter((p) => p.gruppe === gr).map((p) => p.name)));
    const karate: BibEintrag[] = karateBausteine(uniq("Kata"), uniq("Kumite")).map((b) => ({
      key: `k.${b.ref ?? b.name}`, favorit: false, filter: "karate", baustein: b, info: b.art === "kata" ? "Kata · Durchgänge" : b.art === "partner" ? "Partnerübung · Zeit" : "Grundschule · Wiederholungen",
    }));
    return [...karate, ...kraft].sort((a, b) => (a.filter === "karate" ? 1 : 0) - (b.filter === "karate" ? 1 : 0));
  }, [liste]);
  const geraete = useMemo(() => Array.from(new Set(liste.filter((u) => !u.ausgeblendet).map((u) => u.geraet))), [liste]);
  const refs = useMemo(() => liste.map((u) => ({ name: u.name, geraet: u.geraet, muskeln: u.muskeln })), [liste]);

  const flach = e.items;
  const labels = gruppenLabels(flach);
  const inBlock = (bid: string) => flach.filter((x) => x.block === bid);

  const onStart = (ev: DragStartEvent) => {
    const d = ev.active.data.current as { typ: string; baustein?: Baustein } | undefined;
    const id = String(ev.active.id);
    const titel = d?.typ === "lib" ? d.baustein?.name ?? "" : d?.typ === "block" ? e.bloecke.find((b) => `block:${b.id}` === id)?.name ?? "" : e.items.find((x) => `item:${x.id}` === id)?.name ?? "";
    setAktiv({ typ: d?.typ ?? "", titel });
  };
  // Lage des Zeigers zur Zielkarte: mittlere 60 % = Supersatz, Rand = davor oder dahinter einsortieren
  const mitte = (ev: { active: DragMoveEvent["active"]; over: DragMoveEvent["over"]}) => {
    const r = ev.active.rect.current.translated;
    const o = ev.over?.rect;
    if (!r || !o) return null;
    const cy = zeigerY.current ?? r.top + r.height / 2;
    const my = o.top + o.height / 2;
    return { cy, my, nah: Math.abs(cy - my) < o.height * 0.3 };
  };
  const onMove = (ev: DragMoveEvent) => {
    const m = mitte(ev);
    const overId = ev.over ? String(ev.over.id) : "";
    const typ = ev.active.data.current?.typ;
    if (!m || !overId.startsWith("item:") || typ === "block" || !m.nah) return setZiel(null);
    const z = e.items.find((x) => `item:${x.id}` === overId);
    const mitKraft = typ === "lib" ? (ev.active.data.current?.baustein as Baustein).kind === "kraft" : e.items.find((x) => `item:${x.id}` === String(ev.active.id))?.kind === "kraft";
    setZiel(z && z.kind === "kraft" && mitKraft && String(ev.active.id) !== overId ? z.id : null);
  };
  const onEnd = (ev: DragEndEvent) => {
    const zielSS = ziel;
    setZiel(null);
    setAktiv(null);
    const { active, over } = ev;
    if (!over) return;
    const typ = active.data.current?.typ as string;
    const aId = String(active.id);
    const oId = String(over.id);
    const m = mitte(ev);
    const unten = m ? m.cy > m.my : false;
    if (typ === "block") {
      const ziel = oId.startsWith("item:") ? e.items.find((x) => `item:${x.id}` === oId)?.block : oId.replace("block:", "");
      const von = e.bloecke.findIndex((b) => `block:${b.id}` === aId);
      const nach = e.bloecke.findIndex((b) => b.id === ziel);
      if (von >= 0 && nach >= 0 && von !== nach) aendern((x) => verschiebeBlock(x, aId.replace("block:", ""), nach));
      return;
    }
    // Ziel: Block und Position
    const zi = oId.startsWith("item:") ? e.items.find((x) => `item:${x.id}` === oId) : undefined;
    const blockId = zi ? zi.block : oId.startsWith("block:") ? oId.replace("block:", "") : undefined;
    if (typ === "lib") {
      const b = active.data.current?.baustein as Baustein;
      const idx = zi ? inBlock(zi.block).findIndex((x) => x.id === zi.id) + (unten ? 1 : 0) : undefined;
      aendern((x) => {
        const neu = einfuegen(x, b, blockId, idx);
        if (zielSS && zi) {
          const eingefuegt = neu.items.find((i) => !x.items.some((o) => o.id === i.id));
          return eingefuegt ? supersatz(neu, eingefuegt.id, zielSS) : neu;
        }
        return neu;
      });
      return;
    }
    const id = aId.replace("item:", "");
    if (zielSS && zi && zi.id !== id) return aendern((x) => supersatz(x, id, zielSS));
    if (!blockId) return;
    const vorher = e.items.find((x) => x.id === id);
    const liste = inBlock(blockId);
    const oi = zi ? liste.findIndex((x) => x.id === zi.id) : liste.length;
    const gleich = vorher?.block === blockId;
    const idx = zi ? (gleich ? oi : oi + (unten ? 1 : 0)) : liste.length;
    if (zi && zi.id === id) return;
    aendern((x) => verschiebeEintrag(x, id, blockId, idx));
  };

  // Tippen: unten im passenden Block einfügen
  const hinzu = (b: Baustein) => { aendern((x) => einfuegen(x, b)); setMeldung(""); };

  const laden = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data } = await sb.from("workout_templates").select("id, name, items").order("created_at", { ascending: false }).limit(40);
    setVorlagen((data ?? []) as { id: string; name: string; items: unknown }[]);
  }, []);
  useEffect(() => { void laden(); }, [laden]);

  const speichern = async () => {
    const sb = supabase();
    if (!sb) return setMeldung("Nicht angemeldet.");
    if (!e.items.length) return setMeldung("Noch nichts im Plan.");
    const items = zuItems(e);
    const name = e.name.trim() || "Meine Einheit";
    const res = vorlageId ? await sb.from("workout_templates").update({ name, items }).eq("id", vorlageId).select("id").single() : await sb.from("workout_templates").insert({ name, items }).select("id").single();
    if (res.error) return setMeldung(res.error.message.includes("workout_templates") ? "Die Tabellen für das Krafttraining fehlen noch." : "Speichern fehlgeschlagen: " + res.error.message);
    setVorlageId((res.data as { id: string }).id);
    setMeldung("Gespeichert. Im Krafttraining unter „Aus Vorlage“ starten.");
    void laden();
  };
  const oeffne = (v: { id: string; name: string; items: unknown }) => { setE(ausItems(v.name, v.items)); setVerlauf([]); setVorlageId(v.id); setVorlOffen(false); setMeldung(""); };
  const neu = () => { setE(leer()); setVerlauf([]); setVorlageId(null); setMeldung(""); };

  const bearb = e.items.find((x) => x.id === editId) ?? null;
  const patch = (p: Partial<Eintrag>) => bearb && setE((x) => aendere(x, bearb.id, p));

  const tabs = (
    <div className="segmented segmented-tabs bk-tabs" role="group" aria-label="Ansicht" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
      <button type="button" aria-pressed={ansicht === "einheit"} onClick={() => setAnsicht("einheit")}>Einheit</button>
      <button type="button" aria-pressed={ansicht === "woche"} onClick={() => setAnsicht("woche")}>Woche</button>
    </div>
  );
  if (ansicht === "woche") {
    return (
      <>
        <Link href="/training/kraft" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Krafttraining</Link>
        <PageHead title="Plan bauen" tone="training" kalender="training" />
        {tabs}
        <WochenAnsicht />
      </>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={kollision} onDragStart={onStart} onDragMove={onMove} onDragEnd={onEnd} onDragCancel={() => { setAktiv(null); setZiel(null); }}>
      <Link href="/training/kraft" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Krafttraining</Link>
      <PageHead title="Plan bauen" tone="training" kalender="training" />
      {tabs}
      <div className="bk-kopf">
        <input className="input bk-name" aria-label="Name der Einheit" value={e.name} onChange={(ev) => setE({ ...e, name: ev.target.value })} />
        <div className="bk-knoepfe">
          <button type="button" className="pill" onClick={zurueck} disabled={!verlauf.length}>↶ Rückgängig</button>
          <button type="button" className="pill" onClick={() => setVorlOffen(true)}>Vorlagen</button>
          <button type="button" className="pill" onClick={neu}>Neu</button>
          <button type="button" className="btn" onClick={speichern}>Speichern</button>
        </div>
      </div>
      {meldung && <p className="hint" role="status">{meldung}</p>}

      <div className="bk-raster">
        <aside className="card bk-aside" aria-label="Bibliothek">
          <Bibliothek eintraege={bausteine} geraete={geraete} onAdd={hinzu} ziehbar />
        </aside>
        <div className="bk-plan">
          <button type="button" className="btn btn-dark bk-bib-knopf" onClick={() => setBibOffen(true)}><Icon name="plus" size={18} /> Übung hinzufügen</button>
          {e.bloecke.length === 0 && <div className="card bk-leer"><p className="hint">Noch leer. Übung oder Karate-Technik antippen oder hierher ziehen.</p><div className="bk-ablage">Hierher ziehen</div></div>}
          <SortableContext items={e.bloecke.map((b) => `block:${b.id}`)} strategy={verticalListSortingStrategy}>
            {e.bloecke.map((b) => (
              <BlockKarte key={b.id} id={b.id} bkey={b.key} name={b.name} minutenText={`${blockMinuten(flach, b.id)} min`}
                kinder={
                  <SortableContext items={inBlock(b.id).map((x) => `item:${x.id}`)} strategy={verticalListSortingStrategy}>
                    {inBlock(b.id).map((x) => (
                      <Zeile key={x.id} x={x} label={labels[flach.indexOf(x)]} ziel={ziel === x.id} onEdit={() => setEditId(x.id)}
                        onDup={() => aendern((s) => dupliziere(s, x.id))} onDel={() => aendern((s) => entferne(s, x.id))} onLoese={() => aendern((s) => loeseEintrag(s, x.id))} />
                    ))}
                  </SortableContext>
                } />
            ))}
          </SortableContext>
          <Leiste e={e} liste={refs} />
        </div>
      </div>

      <DragOverlay dropAnimation={null}>{aktiv && <div className="bk-overlay"><b>{aktiv.titel}</b></div>}</DragOverlay>

      <EditSheet title="Übung hinzufügen" open={bibOffen} onClose={() => setBibOffen(false)} instant>
        <Bibliothek eintraege={bausteine} geraete={geraete} onAdd={(b) => { hinzu(b); }} ziehbar={false} />
      </EditSheet>

      <EditSheet title="Vorlagen" open={vorlOffen} onClose={() => setVorlOffen(false)} instant>
        <div className="bk-liste">
          {vorlagen.length === 0 && <p className="hint">Noch keine Vorlage.</p>}
          {vorlagen.map((v) => <button key={v.id} type="button" className="bk-karte" onClick={() => oeffne(v)}><span className="bk-karte-text"><b>{v.name}</b><small>{Array.isArray(v.items) ? v.items.length : 0} Einträge</small></span></button>)}
        </div>
      </EditSheet>

      <EditSheet title={bearb?.name ?? "Eintrag"} open={!!bearb} onClose={() => setEditId(null)} instant>
        {bearb && bearb.kind === "kraft" && (
          <div className="bk-edit">
            <Schrittwahl label="Sätze" value={bearb.sets} step={1} min={1} max={12} einheit="" nachkomma={0} onChange={(v) => patch({ sets: v })} />
            <Schrittwahl label="Wiederholungen" value={bearb.reps} step={1} min={1} max={60} einheit="" nachkomma={0} onChange={(v) => patch({ reps: v })} />
            <Schrittwahl label="Gewicht" value={bearb.kg} step={2.5} min={0} max={300} einheit="kg" onChange={(v) => patch({ kg: v })} />
            <Schrittwahl label="Pause" value={bearb.rest_s} step={15} min={0} max={300} einheit="s" nachkomma={0} onChange={(v) => patch({ rest_s: v })} />
          </div>
        )}
        {bearb && bearb.kind === "karate" && (
          <div className="bk-edit">
            <ChipWahl label="Maß" optionen={[{ key: "wdh", label: "Wiederholungen" }, { key: "zeit", label: "Zeit" }, { key: "durchgang", label: "Durchgänge" }]} gewaehlt={[bearb.modus ?? "wdh"]}
              onChange={(k) => k[0] && patch({ modus: k[0] as Eintrag["modus"], reps: k[0] === "zeit" ? 300 : k[0] === "durchgang" ? 3 : 20 })} />
            <Schrittwahl label={bearb.modus === "zeit" ? "Zeit" : bearb.modus === "durchgang" ? "Durchgänge" : "Wiederholungen"} value={bearb.reps} step={bearb.modus === "zeit" ? 30 : bearb.modus === "durchgang" ? 1 : 5} min={1} max={bearb.modus === "zeit" ? 3600 : 100} einheit={bearb.modus === "zeit" ? "s" : ""} nachkomma={0} onChange={(v) => patch({ reps: v })} />
            {bearb.modus !== "durchgang" && <Schrittwahl label="Runden" value={bearb.sets} step={1} min={1} max={10} einheit="" nachkomma={0} onChange={(v) => patch({ sets: v })} />}
          </div>
        )}
      </EditSheet>
    </DndContext>
  );
}
