"use client";

// Wochenansicht des Plan-Baukastens: Vorlagen auf Tage ziehen, „wie letzte Woche“, Einheiten zwischen Tagen verschieben.
// Gespeichert wird in planned_sessions (Kalender, Heute und iPhone lesen es dort). Die Verknüpfung Einheit ↔ Vorlage steht in
// settings.data.planVorlagen (Einheit-Nummer → Vorlagen-Nummer), keine Migration nötig.
import { DndContext, DragOverlay, MouseSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { isoDay } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import { SPORTS, WEEKDAY_LABELS, fromIso, loadSettings, saveSettings, type Session } from "@/lib/training";
import { announceNewData } from "@/lib/refresh";

type Vorlage = { id: string; name: string; items: { kind?: string }[] };

const montag = (d: Date) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const plus = (iso: string, n: number) => { const d = fromIso(iso); d.setDate(d.getDate() + n); return isoDay(d); };
const kw = (iso: string) => {
  const d = fromIso(iso);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const j = new Date(d.getFullYear(), 0, 4, 12);
  return 1 + Math.round(((d.getTime() - j.getTime()) / 86400000 - 3 + ((j.getDay() + 6) % 7)) / 7);
};
const kurz = (iso: string) => fromIso(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });

function VorlageChip({ v }: { v: Vorlage }) {
  const d = useDraggable({ id: `v:${v.id}`, data: { typ: "vorlage", name: v.name } });
  return (
    <button ref={d.setNodeRef} type="button" className={`bk-karte bk-vorlage${d.isDragging ? " ist-gezogen" : ""}`} {...d.attributes} {...d.listeners}>
      <span className="bk-karte-text"><b>{v.name}</b><small>{v.items.length} Einträge{v.items.some((x) => x.kind === "karate") ? " · mit Karate" : ""}</small></span>
    </button>
  );
}

function Einheit({ s, name, vorlageId, heute, onDel }: { s: Session; name: string; vorlageId: string | null; heute: boolean; onDel: () => void }) {
  const frei = s.status === "geplant";
  const d = useDraggable({ id: `s:${s.id}`, data: { typ: "einheit", name }, disabled: !frei });
  return (
    <div ref={d.setNodeRef} className={`bk-woche-einheit${d.isDragging ? " ist-gezogen" : ""}${s.status === "erledigt" ? " erledigt" : ""}`} data-sport={s.sport}>
      <span className="bk-woche-text" {...d.attributes} {...d.listeners}>
        <b>{name}</b>
        <small>{SPORTS[s.sport].label}{s.status === "erledigt" ? " · erledigt" : ""}</small>
      </span>
      {frei && heute && vorlageId && <Link className="btn btn-link" href={`/training/kraft?vorlage=${vorlageId}`}>Starten</Link>}
      {frei && <button type="button" className="icon-btn" aria-label={`${name} entfernen`} onClick={onDel}><Icon name="schliessen" size={18} /></button>}
    </div>
  );
}

function Tag({ iso, label, heute, onPlus, children }: { iso: string; label: string; heute: boolean; onPlus: () => void; children: React.ReactNode }) {
  const d = useDroppable({ id: `d:${iso}` });
  return (
    <section ref={d.setNodeRef} className={`bk-woche-tag${d.isOver ? " ist-ziel" : ""}${heute ? " heute" : ""}`} aria-label={`${label} ${kurz(iso)}`}>
      <div className="bk-woche-kopf"><b>{label}</b><span>{kurz(iso)}</span></div>
      {children}
      <button type="button" className="bk-woche-plus" aria-label={`Einheit am ${label} hinzufügen`} onClick={onPlus}><Icon name="plus" size={18} /></button>
    </section>
  );
}

export default function WochenAnsicht() {
  const [start, setStart] = useState(() => isoDay(montag(new Date())));
  const [sessions, setSessions] = useState<Session[]>([]);
  const [vorlagen, setVorlagen] = useState<Vorlage[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [meldung, setMeldung] = useState("");
  const [aktiv, setAktiv] = useState<string | null>(null);
  const [blatt, setBlatt] = useState<string | null>(null);
  const kopieren = useRef(false);
  const heute = isoDay();
  const tage = useMemo(() => Array.from({ length: 7 }, (_, i) => plus(start, i)), [start]);

  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));

  const laden = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [p, v, s] = await Promise.all([
      sb.from("planned_sessions").select("*").gte("day", start).lte("day", plus(start, 6)).neq("status", "ausgelassen").order("day"),
      sb.from("workout_templates").select("id, name, items").order("created_at", { ascending: false }).limit(40),
      loadSettings(sb),
    ]);
    setSessions((p.data ?? []) as Session[]);
    setVorlagen(((v.data ?? []) as Vorlage[]).map((x) => ({ ...x, items: Array.isArray(x.items) ? x.items : [] })));
    setLinks((s.planVorlagen ?? {}) as Record<string, string>);
  }, [start]);
  useEffect(() => { void laden(); }, [laden]);

  const verknuepfen = async (neu: Record<string, string | null>) => {
    const sb = supabase();
    if (!sb) return;
    const s = await loadSettings(sb);
    const alt = { ...((s.planVorlagen ?? {}) as Record<string, string>) };
    for (const k in neu) { if (neu[k]) alt[k] = neu[k]!; else delete alt[k]; }
    await saveSettings(sb, { ...s, planVorlagen: alt });
    setLinks(alt);
  };

  const legeAn = async (day: string, v: Vorlage | null, sport: Session["sport"]) => {
    const sb = supabase();
    if (!sb) return;
    const kraft = v ? !v.items.every((x) => x.kind === "karate") : sport === "kettlebell";
    const { data, error } = await sb.from("planned_sessions").insert({ day, sport: v ? (kraft ? "kettlebell" : "karate") : sport, time: null, source: "eigen", note: v?.name ?? null }).select("id").single();
    if (error) return setMeldung("Speichern fehlgeschlagen: " + error.message);
    if (v) await verknuepfen({ [(data as { id: string }).id]: v.id });
    announceNewData();
    void laden();
  };
  const verschiebe = async (s: Session, day: string, kopie: boolean) => {
    const sb = supabase();
    if (!sb || s.day === day) return;
    if (kopie) {
      const { data, error } = await sb.from("planned_sessions").insert({ day, sport: s.sport, time: null, source: "eigen", note: s.note }).select("id").single();
      if (error) return setMeldung("Speichern fehlgeschlagen: " + error.message);
      if (links[s.id]) await verknuepfen({ [(data as { id: string }).id]: links[s.id] });
    } else {
      const { error } = await sb.from("planned_sessions").update({ day }).eq("id", s.id);
      if (error) return setMeldung("Speichern fehlgeschlagen: " + error.message);
    }
    announceNewData();
    void laden();
  };
  const entfernen = async (s: Session) => {
    const sb = supabase();
    if (!sb) return;
    await sb.from("planned_sessions").delete().eq("id", s.id);
    if (links[s.id]) await verknuepfen({ [s.id]: null });
    announceNewData();
    void laden();
  };

  // Letzte Woche übernehmen: gleiche Einheiten am gleichen Wochentag, nichts doppelt
  const wieLetzte = async () => {
    const sb = supabase();
    if (!sb) return;
    const { data } = await sb.from("planned_sessions").select("*").gte("day", plus(start, -7)).lte("day", plus(start, -1)).neq("status", "ausgelassen");
    const alt = (data ?? []) as Session[];
    const neu = alt.filter((a) => !sessions.some((s) => s.day === plus(a.day, 7) && s.sport === a.sport && (s.note ?? "") === (a.note ?? "")));
    if (!neu.length) return setMeldung(alt.length ? "Die Woche ist schon wie letzte Woche." : "Letzte Woche war nichts geplant.");
    const { data: ins, error } = await sb.from("planned_sessions").insert(neu.map((a) => ({ day: plus(a.day, 7), sport: a.sport, time: null, source: "eigen", note: a.note, ...(a.sport_label ? { sport_label: a.sport_label } : {}) }))).select("id");
    if (error) return setMeldung("Speichern fehlgeschlagen: " + error.message);
    const neuLinks: Record<string, string | null> = {};
    ((ins ?? []) as { id: string }[]).forEach((r, i) => { const v = links[neu[i].id]; if (v) neuLinks[r.id] = v; });
    if (Object.keys(neuLinks).length) await verknuepfen(neuLinks);
    setMeldung(`${neu.length} ${neu.length === 1 ? "Einheit" : "Einheiten"} übernommen.`);
    announceNewData();
    void laden();
  };

  const onStart = (ev: DragStartEvent) => {
    setAktiv(String((ev.active.data.current as { name?: string })?.name ?? ""));
    const a = ev.activatorEvent as MouseEvent | undefined;
    kopieren.current = !!(a && (a.altKey || a.ctrlKey));
  };
  const onEnd = (ev: DragEndEvent) => {
    setAktiv(null);
    const o = ev.over ? String(ev.over.id) : "";
    if (!o.startsWith("d:")) return;
    const day = o.slice(2);
    const id = String(ev.active.id);
    if (id.startsWith("v:")) { const v = vorlagen.find((x) => x.id === id.slice(2)); if (v) void legeAn(day, v, "kettlebell"); }
    else { const s = sessions.find((x) => x.id === id.slice(2)); if (s) void verschiebe(s, day, kopieren.current); }
  };

  const nameVon = (s: Session) => (links[s.id] ? vorlagen.find((v) => v.id === links[s.id])?.name : null) ?? s.note ?? s.sport_label ?? SPORTS[s.sport].label;

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setAktiv(null)}>
      <div className="bk-woche-nav">
        <button type="button" className="icon-btn" aria-label="Vorige Woche" onClick={() => setStart(plus(start, -7))}><Icon name="zurueck" size={18} /></button>
        <b>Woche {kw(start)} · {kurz(start)} bis {kurz(plus(start, 6))}</b>
        <button type="button" className="icon-btn" aria-label="Nächste Woche" onClick={() => setStart(plus(start, 7))}><Icon name="weiter" size={18} /></button>
        <button type="button" className="pill" onClick={wieLetzte}>Wie letzte Woche</button>
      </div>
      {meldung && <p className="hint" role="status">{meldung}</p>}

      <section className="card bk-woche-vorlagen" aria-label="Vorlagen">
        <h2>Vorlagen auf einen Tag ziehen</h2>
        {vorlagen.length === 0 ? <p className="hint">Noch keine Vorlage. Unter „Einheit“ eine bauen und speichern.</p> : <div className="bk-liste">{vorlagen.map((v) => <VorlageChip key={v.id} v={v} />)}</div>}
      </section>

      <div className="bk-woche">
        {tage.map((iso, i) => (
          <Tag key={iso} iso={iso} label={WEEKDAY_LABELS[i]} heute={iso === heute} onPlus={() => setBlatt(iso)}>
            {sessions.filter((s) => s.day === iso).map((s) => <Einheit key={s.id} s={s} name={nameVon(s)} vorlageId={links[s.id] ?? null} heute={iso === heute} onDel={() => entfernen(s)} />)}
          </Tag>
        ))}
      </div>

      <DragOverlay dropAnimation={null}>{aktiv && <div className="bk-overlay"><b>{aktiv}</b></div>}</DragOverlay>

      <EditSheet title={blatt ? `Einheit am ${kurz(blatt)}` : "Einheit"} open={!!blatt} onClose={() => setBlatt(null)} instant>
        <div className="bk-liste">
          {vorlagen.map((v) => <button key={v.id} type="button" className="bk-karte" onClick={() => { if (blatt) void legeAn(blatt, v, "kettlebell"); setBlatt(null); }}><span className="bk-karte-text"><b>{v.name}</b><small>Vorlage · {v.items.length} Einträge</small></span></button>)}
          {(["kettlebell", "karate", "klettern", "ausdauer"] as const).map((sp) => <button key={sp} type="button" className="bk-karte" onClick={() => { if (blatt) void legeAn(blatt, null, sp); setBlatt(null); }}><span className="bk-karte-text"><b>{SPORTS[sp].label}</b><small>ohne Vorlage</small></span></button>)}
        </div>
      </EditSheet>
    </DndContext>
  );
}
