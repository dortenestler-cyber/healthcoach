"use client";

import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, pointerWithin, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragMoveEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PageHead from "@/components/PageHead";
import WochenLeiste from "@/components/training/baukasten/WochenLeiste";
import Folgen from "@/components/training/baukasten/Folgen";
import { useWoche, plus } from "@/components/training/baukasten/useWoche";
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
import { LISTE_REIHE, muskelName, wirksameSaetze, type EinheitM } from "@/lib/muskeln";
import { KATALOG_REFS, ladeEinheiten, planBelastung, type PlanItem } from "@/lib/erholungPlan";
import { wochenRaster } from "@/lib/wochenRaster";
import { SPORTS, WEEKDAY_LABELS, type Session } from "@/lib/training";
import { supabase } from "@/lib/supabase";
import { anzeigeName, geraetText, useBibliothek } from "@/lib/uebungen";
import { isoDay } from "@/lib/dates";

const kollision: CollisionDetection = (args) => {
  const typ = args.active.data.current?.typ;
  if (typ === "vorlage" || typ === "einheit") return pointerWithin({ ...args, droppableContainers: args.droppableContainers.filter((c) => String(c.id).startsWith("d:")) });
  const art = (id: unknown) => args.droppableContainers.find((c) => c.id === id)?.data.current?.typ;
  const ohneTage = { ...args, droppableContainers: args.droppableContainers.filter((c) => !String(c.id).startsWith("d:")) };
  if (typ === "block") return closestCenter({ ...ohneTage, droppableContainers: ohneTage.droppableContainers.filter((c) => c.data.current?.typ === "block") });
  const treffer = pointerWithin(ohneTage);
  const items = treffer.filter((t) => art(t.id) === "item");
  if (items.length) return items;
  if (treffer.length) return treffer;
  return closestCenter(ohneTage);
};

const infoVon = (x: Eintrag) => (x.kind === "karate" ? (x.art === "kata" ? "Kata" : x.art === "partner" ? "Partnerübung" : "Technik") : [x.geraet ? geraetText({ geraet: x.geraet }) : "", x.muskeln[0] ? muskelName(x.muskeln[0]) : ""].filter(Boolean).join(" · "));

function Wert({ x }: { x: Eintrag }) {
  if (x.kind === "karate") return <span className="bk-werte"><i>{karateWert(x)}</i></span>;
  return <span className="bk-werte"><i>{x.sets} × {x.reps}</i>{x.kg > 0 && <i>{String(x.kg).replace(".", ",")} kg</i>}{x.rest_s > 0 && <i>Pause {x.rest_s} s</i>}</span>;
}

function Zeile({ x, label, ziel, gewaehlt, onKlick, onMenue, onDup, onDel, onLoese }: { x: Eintrag; label: string | null; ziel: boolean; gewaehlt: boolean; onKlick: (ev: React.MouseEvent) => void; onMenue: (ev: React.MouseEvent) => void; onDup: () => void; onDel: () => void; onLoese: () => void }) {
  const s = useSortable({ id: `item:${x.id}`, data: { typ: "item" } });
  const stil = { transform: CSS.Transform.toString(s.transform), transition: s.transition };
  return (
    <div ref={s.setNodeRef} style={stil} onContextMenu={onMenue} className={`bk-zeile${x.gruppe !== null ? " in-gruppe" : ""}${ziel ? " ist-ziel" : ""}${gewaehlt ? " gewaehlt" : ""}${s.isDragging ? " ist-gezogen" : ""}`}>
      <button type="button" className="bk-griff" aria-label={`${x.name} verschieben`} {...s.attributes} {...s.listeners}>⋮⋮</button>
      <button type="button" className="bk-zeile-text" onClick={onKlick} aria-pressed={gewaehlt} aria-label={`${x.name} bearbeiten`}>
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

export default function BaukastenView() {
  const { liste } = useBibliothek();
  const woche = useWoche();
  const [gewTag, setGewTag] = useState<string | null>(null);
  const [gewSession, setGewSession] = useState<string | null>(null);
  const [geaendert, setGeaendert] = useState(false);
  const [auswahl, setAuswahl] = useState<string[]>([]);
  const [menue, setMenue] = useState<{ x: number; y: number; id: string } | null>(null);
  const [einheiten, setEinheiten] = useState<EinheitM[]>([]);
  const [e, setE] = useState<Entwurf>(leer());
  const [verlauf, setVerlauf] = useState<Entwurf[]>([]);
  const router = useRouter();
  const [vorlageId, setVorlageId] = useState<string | null>(null);
  const [bibOffen, setBibOffen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [meldung, setMeldung] = useState("");
  const kopieren = useRef(false);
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
    setGeaendert(true);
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
    kopieren.current = !!(ev.activatorEvent as MouseEvent | undefined && ((ev.activatorEvent as MouseEvent).altKey || (ev.activatorEvent as MouseEvent).ctrlKey));
    const titel = d?.typ === "vorlage" || d?.typ === "einheit" ? String((ev.active.data.current as { name?: string }).name ?? "") : d?.typ === "lib" ? d.baustein?.name ?? "" : d?.typ === "block" ? e.bloecke.find((b) => `block:${b.id}` === id)?.name ?? "" : e.items.find((x) => `item:${x.id}` === id)?.name ?? "";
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
    if (typ === "vorlage" || typ === "einheit") return tagAblegen(aId, oId);
    if (oId.startsWith("d:")) return;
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

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    void ladeEinheiten(sb, 14).then(setEinheiten);
  }, []);

  const vorlageMap = useMemo(() => new Map(woche.vorlagen.map((v) => [v.id, v])), [woche.vorlagen]);
  const bestaetige = () => !geaendert || window.confirm("Änderungen an der Einheit verwerfen?");
  const oeffne = (v: { id: string; name: string; items: unknown }) => { setE(ausItems(v.name, v.items)); setVerlauf([]); setVorlageId(v.id); setGeaendert(false); setAuswahl([]); setMeldung(""); };
  const oeffneVorlage = (id: string) => {
    const v = vorlageMap.get(id);
    if (!v || !bestaetige()) return;
    setGewSession(null);
    oeffne(v);
    setBibOffen(false);
  };
  const neu = () => {
    if (!bestaetige()) return;
    setE(leer()); setVerlauf([]); setVorlageId(null); setGewSession(null); setGeaendert(false); setAuswahl([]); setMeldung("");
  };
  const waehle = (sess: Session | null, tag: string) => {
    if (!sess) { setGewTag(tag); setGewSession(null); setAuswahl([]); return; }
    if (sess.id === gewSession) { setGewTag(tag); return; }
    if (!bestaetige()) return;
    setGewTag(tag);
    setGewSession(sess.id);
    const v = vorlageMap.get(woche.links[sess.id] ?? "");
    if (v) oeffne(v);
    else { setE(leer()); setVerlauf([]); setVorlageId(null); setGeaendert(false); setAuswahl([]); }
  };
  const tagAblegen = (aId: string, oId: string) => {
    if (!oId.startsWith("d:")) return;
    const day = oId.slice(2);
    if (aId.startsWith("v:")) {
      const v = vorlageMap.get(aId.slice(2));
      if (v) void woche.legeAn(day, v, "kettlebell").then(() => setGewTag(day));
    } else {
      const sess = woche.sessions.find((x) => x.id === aId.slice(2));
      if (sess) void woche.verschiebe(sess, day, kopieren.current).then(() => { if (!kopieren.current && gewSession === sess.id) setGewTag(day); });
    }
  };

  const speichern = async (): Promise<string | null> => {
    const sb = supabase();
    if (!sb) { setMeldung("Nicht angemeldet."); return null; }
    if (!e.items.length) { setMeldung("Noch nichts im Plan."); return null; }
    const items = zuItems(e);
    const name = e.name.trim() || "Meine Einheit";
    const res = vorlageId ? await sb.from("workout_templates").update({ name, items }).eq("id", vorlageId).select("id").single() : await sb.from("workout_templates").insert({ name, items }).select("id").single();
    if (res.error) { setMeldung(res.error.message.includes("workout_templates") ? "Die Tabellen für das Krafttraining fehlen noch." : "Speichern fehlgeschlagen: " + res.error.message); return null; }
    const vid = (res.data as { id: string }).id;
    setVorlageId(vid);
    setGeaendert(false);
    let text = "Gespeichert. Im Krafttraining unter „Aus Vorlage“ starten.";
    if (gewSession) {
      if (!woche.links[gewSession]) await woche.verknuepfen({ [gewSession]: vid });
    } else if (gewTag && !woche.sessions.some((x) => x.day === gewTag && woche.links[x.id] === vid)) {
      const nid = await woche.legeAn(gewTag, { id: vid, name, items: items as { kind?: string }[] }, "kettlebell");
      if (nid) { setGewSession(nid); text = `Gespeichert und am ${WEEKDAY_LABELS[Math.max(0, woche.tage.indexOf(gewTag))]} eingeplant.`; }
    }
    setMeldung(text);
    void woche.laden();
    return vid;
  };

  // Starten: erst speichern (nur wenn nötig), dann das Krafttraining mit dieser Vorlage öffnen
  const starten = async () => {
    const vid = vorlageId && !geaendert ? vorlageId : await speichern();
    if (vid) router.push(`/training/kraft?vorlage=${vid}`);
  };

  const bearb = e.items.find((x) => x.id === editId) ?? null;
  const patch = (p: Partial<Eintrag>) => { if (!bearb) return; setE((x) => aendere(x, bearb.id, p)); setGeaendert(true); };

  // Mehrfachauswahl und Tastatur
  const klick = (ev: React.MouseEvent, id: string) => {
    if (ev.shiftKey || ev.metaKey || ev.ctrlKey || auswahl.length) setAuswahl((a) => (a.includes(id) ? a.filter((i) => i !== id) : [...a, id]));
    else setEditId(id);
  };
  const reihenfolge = (ids: string[]) => flach.filter((x) => ids.includes(x.id)).map((x) => x.id);
  const auswahlDup = () => { const ids = reihenfolge(auswahl); aendern((x) => ids.reduce((a, id) => dupliziere(a, id), x)); };
  const auswahlWeg = () => { const ids = auswahl; aendern((x) => ids.reduce((a, id) => entferne(a, id), x)); setAuswahl([]); };
  const auswahlSuper = () => {
    const ids = reihenfolge(auswahl).filter((id) => flach.find((x) => x.id === id)?.kind === "kraft");
    if (ids.length < 2) return;
    aendern((x) => ids.slice(1).reduce((a, id) => supersatz(a, id, ids[0]), x));
    setAuswahl([]);
  };
  const verschieb = (id: string, d: number) => {
    const x = flach.find((i) => i.id === id);
    if (!x) return;
    const liste = inBlock(x.block);
    const j = liste.findIndex((i) => i.id === id) + d;
    if (j < 0 || j >= liste.length) return;
    aendern((st) => verschiebeEintrag(st, id, x.block, j));
  };
  useEffect(() => {
    const h = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement | null;
      const tippt = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      const mod = ev.ctrlKey || ev.metaKey;
      const k = ev.key.toLowerCase();
      if (mod && k === "s") { ev.preventDefault(); void speichern(); return; }
      if (editId || bibOffen) return;
      if (ev.key === "Escape") { setMenue(null); setAuswahl([]); return; }
      if (tippt) return;
      if (mod && k === "z") { ev.preventDefault(); zurueck(); return; }
      if (mod && k === "d" && auswahl.length) { ev.preventDefault(); auswahlDup(); return; }
      if ((ev.key === "Delete" || ev.key === "Backspace") && auswahl.length) { ev.preventDefault(); auswahlWeg(); return; }
      if (ev.key === "/") { ev.preventDefault(); document.querySelector<HTMLInputElement>('input[aria-label="Übung suchen"]')?.focus(); return; }
      if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown") && auswahl.length === 1) { ev.preventDefault(); verschieb(auswahl[0], ev.key === "ArrowUp" ? -1 : 1); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
  useEffect(() => {
    if (!menue) return;
    const zu = () => setMenue(null);
    window.addEventListener("click", zu);
    return () => window.removeEventListener("click", zu);
  }, [menue]);

  // Woche: Belastung und Dauer je Tag aus den verknüpften Vorlagen, der Entwurf im Editor zählt live
  const eLast = useMemo(() => planBelastung(zuItems(e) as PlanItem[]), [e]);
  const eMin = minuten(e.items);
  const tageDaten = useMemo(() => {
    const last: Record<string, Record<string, number>> = {};
    const min: Record<string, number> = {};
    const add = (iso: string, l: Record<string, number>) => { const t = (last[iso] ??= {}); for (const k in l) t[k] = (t[k] ?? 0) + l[k]; };
    for (const sess of woche.sessions) {
      const v = vorlageMap.get(woche.links[sess.id] ?? "");
      const imEditor = sess.id === gewSession;
      add(sess.day, imEditor ? eLast : v ? planBelastung(v.items as PlanItem[]) : {});
      min[sess.day] = (min[sess.day] ?? 0) + (imEditor ? eMin : v ? minuten(ausItems(v.name, v.items).items) : sess.duration_min ?? 0);
    }
    const belegt = gewTag && vorlageId && woche.sessions.some((x) => x.day === gewTag && woche.links[x.id] === vorlageId);
    if (gewTag && !gewSession && !belegt && e.items.length) { add(gewTag, eLast); min[gewTag] = (min[gewTag] ?? 0) + eMin; }
    return { last, min };
  }, [woche.sessions, woche.links, vorlageMap, gewSession, gewTag, vorlageId, eLast, eMin, e.items.length]);
  const raster = useMemo(() => {
    const vorlauf = [-3, -2, -1].map((n) => plus(woche.start, n));
    const alle = [...vorlauf, ...woche.tage];
    const log: Record<string, Record<string, number>> = {};
    for (const en of einheiten) {
      const w = wirksameSaetze(en.saetze, refs.length ? refs : KATALOG_REFS);
      const t = (log[isoDay(new Date(en.ende))] ??= {});
      for (const k in w) t[k] = (t[k] ?? 0) + w[k];
    }
    const last: Record<string, Record<string, number>> = {};
    for (const iso of alle) {
      const a = tageDaten.last[iso] ?? {};
      const b = log[iso] ?? {};
      const m: Record<string, number> = {};
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) m[k] = Math.max(a[k] ?? 0, b[k] ?? 0);
      last[iso] = m;
    }
    return wochenRaster(alle, last, 7, LISTE_REIHE);
  }, [woche.start, woche.tage, einheiten, refs, tageDaten]);
  const effTag = gewSession ? woche.sessions.find((x) => x.id === gewSession)?.day ?? gewTag : gewTag;
  const tagWarnung = useMemo(() => {
    const k = raster.konflikte.filter((x) => x.tag === effTag);
    if (!k.length) return null;
    const namen = Array.from(new Set(k.map((x) => muskelName(x.muskel)))).slice(0, 3);
    return `${namen.join(", ")} ${k.length === 1 ? "ist" : "sind"} erst am ${k[0].erholtAb} wieder erholt.`;
  }, [raster, effTag]);
  const nameVon = (sess: Session) => (sess.id === gewSession && e.name.trim() ? e.name : vorlageMap.get(woche.links[sess.id] ?? "")?.name ?? sess.note ?? sess.sport_label ?? SPORTS[sess.sport].label);
  const minWoche = woche.tage.reduce((a, iso) => a + (tageDaten.min[iso] ?? 0), 0);
  const bibVorlagen = woche.vorlagen.map((v) => ({ id: v.id, name: v.name, info: `${v.items.length} Einträge${v.items.some((x) => x.kind === "karate") ? " · mit Karate" : ""}` }));
  const tagName = effTag ? `${WEEKDAY_LABELS[Math.max(0, woche.tage.indexOf(effTag))]} ${new Date(effTag + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })}` : null;
  const msg = meldung || woche.meldung;

  return (
    <DndContext sensors={sensors} collisionDetection={kollision} onDragStart={onStart} onDragMove={onMove} onDragEnd={onEnd} onDragCancel={() => { setAktiv(null); setZiel(null); }}>
      <Link href="/training/kraft" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Krafttraining</Link>
      <PageHead title="Plan bauen" tone="training" kalender="training" />
      <div className="bk-seite">
      <div className="bk-kopf">
        <div className="bk-kopf-name">
          {tagName && <span className="eyebrow">{tagName}</span>}
          <input className="input bk-name" aria-label="Name der Einheit" value={e.name} onChange={(ev) => { setE({ ...e, name: ev.target.value }); setGeaendert(true); }} />
        </div>
        <div className="bk-knoepfe">
          <button type="button" className="pill" onClick={zurueck} disabled={!verlauf.length}>↶ Rückgängig</button>
          <button type="button" className="pill" onClick={() => void woche.wieLetzte()}>Wie letzte Woche</button>
          <button type="button" className="pill" onClick={neu}>Neu</button>
          <button type="button" className="pill" onClick={() => void speichern()}>Speichern</button>
          <button type="button" className="btn" onClick={() => void starten()} disabled={!e.items.length}>Training starten</button>
        </div>
      </div>
      {msg && <p className="hint" role="status">{msg}</p>}

      <WochenLeiste woche={woche} gewSession={gewSession} gewTag={gewTag} onWaehle={waehle} nameVon={nameVon} balkenVon={(iso) => ((tageDaten.min[iso] ?? 0) / 90) * 100} />

      <div className="bk-raster">
        <aside className="card bk-aside" aria-label="Bibliothek">
          <Bibliothek eintraege={bausteine} geraete={geraete} onAdd={hinzu} ziehbar vorlagen={bibVorlagen} onVorlage={oeffneVorlage} />
        </aside>
        <div className="bk-plan">
          <button type="button" className="btn btn-dark bk-bib-knopf" onClick={() => setBibOffen(true)}><Icon name="plus" size={18} /> Übung hinzufügen</button>
          {auswahl.length > 0 && (
            <div className="card bk-auswahl" role="toolbar" aria-label="Auswahl">
              <b>{auswahl.length} ausgewählt</b>
              <button type="button" className="pill" onClick={auswahlSuper} disabled={reihenfolge(auswahl).filter((id) => flach.find((x) => x.id === id)?.kind === "kraft").length < 2}>Supersatz</button>
              <button type="button" className="pill" onClick={auswahlDup}>Duplizieren</button>
              <button type="button" className="pill" onClick={auswahlWeg}>Entfernen</button>
              <button type="button" className="pill" onClick={() => setAuswahl([])}>Aufheben</button>
            </div>
          )}
          {e.bloecke.length === 0 && <div className="card bk-leer"><p className="hint">Noch leer. Übung oder Karate-Technik antippen oder hierher ziehen.</p><div className="bk-ablage">Hierher ziehen</div></div>}
          <SortableContext items={e.bloecke.map((b) => `block:${b.id}`)} strategy={verticalListSortingStrategy}>
            {e.bloecke.map((b) => (
              <BlockKarte key={b.id} id={b.id} bkey={b.key} name={b.name} minutenText={`${blockMinuten(flach, b.id)} min`}
                kinder={
                  <SortableContext items={inBlock(b.id).map((x) => `item:${x.id}`)} strategy={verticalListSortingStrategy}>
                    {inBlock(b.id).map((x) => (
                      <Zeile key={x.id} x={x} label={labels[flach.indexOf(x)]} ziel={ziel === x.id} gewaehlt={auswahl.includes(x.id)} onKlick={(ev) => klick(ev, x.id)}
                        onMenue={(ev) => { ev.preventDefault(); setMenue({ x: ev.clientX, y: ev.clientY, id: x.id }); }}
                        onDup={() => aendern((s) => dupliziere(s, x.id))} onDel={() => aendern((s) => entferne(s, x.id))} onLoese={() => aendern((s) => loeseEintrag(s, x.id))} />
                    ))}
                  </SortableContext>
                } />
            ))}
          </SortableContext>
        </div>
        <Folgen minEinheit={eMin} minWoche={minWoche} plan={eLast} raster={raster} tage={woche.tage} tagWarnung={tagWarnung} gewTag={effTag} />
      </div>
      </div>

      <DragOverlay dropAnimation={null}>{aktiv && <div className="bk-overlay"><b>{aktiv.titel}</b></div>}</DragOverlay>

      {menue && (() => {
        const x = flach.find((i) => i.id === menue.id);
        if (!x) return null;
        return (
          <div className="bk-menue card" role="menu" style={{ left: Math.min(menue.x, window.innerWidth - 200), top: Math.min(menue.y, window.innerHeight - 190) }}>
            <button type="button" role="menuitem" onClick={() => setEditId(x.id)}>Bearbeiten</button>
            <button type="button" role="menuitem" onClick={() => aendern((s) => dupliziere(s, x.id))}>Duplizieren</button>
            {x.gruppe !== null && <button type="button" role="menuitem" onClick={() => aendern((s) => loeseEintrag(s, x.id))}>Supersatz lösen</button>}
            <button type="button" role="menuitem" onClick={() => aendern((s) => entferne(s, x.id))}>Entfernen</button>
          </div>
        );
      })()}

      <EditSheet title="Übung hinzufügen" open={bibOffen} onClose={() => setBibOffen(false)} instant>
        <Bibliothek eintraege={bausteine} geraete={geraete} onAdd={(b) => { hinzu(b); }} ziehbar={false} vorlagen={bibVorlagen} onVorlage={oeffneVorlage} />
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
