"use client";

// Wochenleiste oben im Baukasten: sieben Tage, Einheiten als Chips (ziehbar), Tage als Ablage. Der DndContext liegt in BaukastenView.
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { SPORTS, WEEKDAY_LABELS, type Session } from "@/lib/training";
import { isoDay } from "@/lib/dates";
import { kurz, kw, plus, type Woche } from "@/components/training/baukasten/useWoche";

function Chip({ s, name, gewaehlt, onWaehle, onDel }: { s: Session; name: string; gewaehlt: boolean; onWaehle: () => void; onDel: () => void }) {
  const frei = s.status === "geplant";
  const d = useDraggable({ id: `s:${s.id}`, data: { typ: "einheit", name }, disabled: !frei });
  return (
    <div ref={d.setNodeRef} className={`bk-woche-einheit${d.isDragging ? " ist-gezogen" : ""}${s.status === "erledigt" ? " erledigt" : ""}${gewaehlt ? " gewaehlt" : ""}`} data-sport={s.sport}>
      <button type="button" className="bk-woche-text" onClick={onWaehle} {...d.attributes} {...d.listeners}>
        <b>{name}</b>
        <small>{SPORTS[s.sport].label}{s.status === "erledigt" ? " · erledigt" : ""}</small>
      </button>
      {frei && <button type="button" className="icon-btn bk-woche-del" aria-label={`${name} entfernen`} onClick={onDel}><Icon name="schliessen" size={18} /></button>}
    </div>
  );
}

function Tag({ iso, label, heute, gewaehlt, onWaehle, onPlus, balken, children }: { iso: string; label: string; heute: boolean; gewaehlt: boolean; onWaehle: () => void; onPlus: () => void; balken: number; children: React.ReactNode }) {
  const d = useDroppable({ id: `d:${iso}` });
  return (
    <section ref={d.setNodeRef} className={`bk-woche-tag${d.isOver ? " ist-ziel" : ""}${heute ? " heute" : ""}${gewaehlt ? " gewaehlt" : ""}`} aria-label={`${label} ${kurz(iso)}`}>
      <button type="button" className="bk-woche-kopf" onClick={onWaehle} aria-pressed={gewaehlt}><b>{label}</b><span>{kurz(iso)}{heute ? " · heute" : ""}</span></button>
      {children}
      <button type="button" className="bk-woche-plus" aria-label={`Einheit am ${label} hinzufügen`} onClick={onPlus}><Icon name="plus" size={18} /></button>
      {balken > 0 && <div className="bk-woche-last" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.round(balken))}%` }} /></div>}
    </section>
  );
}

export default function WochenLeiste({ woche, gewSession, gewTag, onWaehle, nameVon, balkenVon }: {
  woche: Woche; gewSession: string | null; gewTag: string | null; onWaehle: (s: Session | null, tag: string) => void;
  nameVon: (s: Session) => string; balkenVon: (iso: string) => number;
}) {
  const [blatt, setBlatt] = useState<string | null>(null);
  const heute = isoDay();
  const { tage, sessions, vorlagen, start, setStart } = woche;
  return (
    <section className="bk-leiste-woche" aria-label="Woche">
      <div className="bk-woche-nav">
        <button type="button" className="icon-btn" aria-label="Vorige Woche" onClick={() => setStart(plus(start, -7))}><Icon name="zurueck" size={18} /></button>
        <b>Woche {kw(start)} · {kurz(start)} bis {kurz(plus(start, 6))}</b>
        <button type="button" className="icon-btn" aria-label="Nächste Woche" onClick={() => setStart(plus(start, 7))}><Icon name="weiter" size={18} /></button>
      </div>
      <div className="bk-woche">
        {tage.map((iso, i) => (
          <Tag key={iso} iso={iso} label={WEEKDAY_LABELS[i]} heute={iso === heute} gewaehlt={gewTag === iso} balken={balkenVon(iso)} onWaehle={() => onWaehle(null, iso)} onPlus={() => setBlatt(iso)}>
            {sessions.filter((s) => s.day === iso).map((s) => <Chip key={s.id} s={s} name={nameVon(s)} gewaehlt={gewSession === s.id} onWaehle={() => onWaehle(s, iso)} onDel={() => void woche.entfernen(s)} />)}
          </Tag>
        ))}
      </div>
      <EditSheet title={blatt ? `Einheit am ${kurz(blatt)}` : "Einheit"} open={!!blatt} onClose={() => setBlatt(null)} instant>
        <div className="bk-liste">
          {vorlagen.map((v) => <button key={v.id} type="button" className="bk-karte" onClick={() => { if (blatt) void woche.legeAn(blatt, v, "kettlebell"); setBlatt(null); }}><span className="bk-karte-text"><b>{v.name}</b><small>Vorlage · {v.items.length} Einträge</small></span></button>)}
          {(["kettlebell", "karate", "klettern", "ausdauer"] as const).map((sp) => <button key={sp} type="button" className="bk-karte" onClick={() => { if (blatt) void woche.legeAn(blatt, null, sp); setBlatt(null); }}><span className="bk-karte-text"><b>{SPORTS[sp].label}</b><small>Ohne Vorlage</small></span></button>)}
        </div>
      </EditSheet>
    </section>
  );
}
