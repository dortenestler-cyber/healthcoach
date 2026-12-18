"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PageHead from "@/components/PageHead";
import ChipWahl from "@/components/ui/ChipWahl";
import EditSheet from "@/components/ui/EditSheet";
import Icon from "@/components/ui/Icon";
import { UebungsMini, UebungsPaar, type Beschr } from "@/components/training/kraft/UebungsBild";
import { anzeigeName, geraetText, sucheTreffer, useBibliothek, type Uebung } from "@/lib/uebungen";
import { supabase } from "@/lib/supabase";
import { GERAET_LABEL as GERAET_TEXT, GERAETE, MUSKELN } from "@/lib/uebungenKatalog";
import { TECHNIKEN, technik as technikFinden, type Fokus } from "@/lib/karate/grundschule";

type Eingabe = { name: string; geraet: string; muskeln: string[]; notiz: string; technik: string | null };
// Muskeln, die eine Technik vor allem fordert (Fokus der Grundschule)
const FOKUS_MUSKELN: Record<Fokus, string[]> = { arm: ["schultern", "brust", "trizeps"], arm2: ["schultern", "brust", "trizeps"], beine: ["quads", "gesaess"], bein2: ["quads", "gesaess"], rumpf: ["rumpf"] };
const technikMuskeln = (key: string | null) => [...new Set((key ? technikFinden(key)?.fokus ?? [] : []).flatMap((f) => FOKUS_MUSKELN[f]))];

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
        .filter((u) => (filter === "alle" ? true : filter === "favoriten" ? u.favorit : filter === "eigen" ? u.eigen : filter === "karate" ? !!u.karate || !!u.technik : u.geraet === filter))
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
              <span className="row-strong">{anzeigeName(u, liste)}{u.ausgeblendet ? " (ausgeblendet)" : ""}</span>
              <span className="meta">{u.technik ? "Kombi · " : ""}{geraetText(u)}{filter === "karate" && u.karate ? ` · ${u.karate}` : ""} · {u.muskeln.map((m) => MUSKELN[m] ?? m).join(", ") || "ohne Muskelgruppe"}</span>
            </button>
            <button type="button" className={u.favorit ? "uebung-stern an" : "uebung-stern"} aria-pressed={u.favorit} aria-label={`${u.name} als Favorit`} onClick={() => aendern(u, { favorit: !u.favorit })}>
              <Icon name="stern" size={20} />
            </button>
          </div>
        ))}
        {treffer.length > mehr && <button type="button" className="btn btn-quiet" onClick={() => setMehr(mehr + SEITE)}>Mehr anzeigen</button>}
      </section>

      <EditSheet title={gewaehlt ? anzeigeName(gewaehlt, liste) : ""} open={!!gewaehlt} onClose={() => setOffen(null)} instant>
        {gewaehlt && (
          <>
            <span className="meta">{geraetText(gewaehlt)}{gewaehlt.karate ? ` · Karate: ${gewaehlt.karate}` : ""}</span>
            <UebungsPaar b={beschr(gewaehlt)} />
            <ZumPlan key={gewaehlt.key} name={anzeigeName(gewaehlt, liste)} kb={gewaehlt.geraet === "kettlebell"} />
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
          if (bearbeiten && bearbeiten !== "neu") await aendern(bearbeiten, { name: e.name, geraet: e.geraet, muskeln: e.muskeln, notiz: e.notiz, technik: e.technik });
          else await anlegen(e);
          setBearbeiten(null);
        }}
        onDelete={bearbeiten && bearbeiten !== "neu" ? async () => { await loeschen(bearbeiten); setBearbeiten(null); } : undefined}
      />
    </>
  );
}

function EigeneUebung({ u, onClose, onSave, onDelete }: { u: Uebung | "neu" | null; onClose: () => void; onSave: (e: Eingabe) => void; onDelete?: () => void }) {
  const start = u && u !== "neu" ? u : null;
  // Zustand bei jedem Öffnen neu: key am Blatt
  return <EigeneInhalt key={start?.key ?? (u ? "neu" : "zu")} start={start} offen={!!u} onClose={onClose} onSave={onSave} onDelete={onDelete} />;
}

function EigeneInhalt({ start, offen, onClose, onSave, onDelete }: { start: Uebung | null; offen: boolean; onClose: () => void; onSave: (e: Eingabe) => void; onDelete?: () => void }) {
  const [name, setName] = useState(start?.name ?? "");
  const [geraet, setGeraet] = useState(start?.geraet ?? "kettlebell");
  const [muskeln, setMuskeln] = useState<string[]>(start?.muskeln ?? []);
  const [notiz, setNotiz] = useState(start?.notiz ?? "");
  const [kombi, setKombi] = useState(!!start?.technik);
  const [tk, setTk] = useState<string | null>(start?.technik ?? null);
  const [nameVonHand, setNameVonHand] = useState(!!start);
  const techName = (k: string | null) => (k ? technikFinden(k)?.name ?? "" : "");
  const vorschlag = (k: string | null, g: string) => (k ? `${techName(k)} ${g === "kabel" ? "am Kabel" : g === "kettlebell" ? "mit Kettlebell" : g === "sonstiges" ? "mit Band" : `(${GERAET_TEXT[g] ?? g})`}` : "");
  const technikWaehlen = (k: string | null) => {
    setTk(k);
    if (k) setMuskeln((m) => [...new Set([...m, ...technikMuskeln(k)])]);
    if (!nameVonHand) setName(vorschlag(k, geraet));
  };
  const geraetWaehlen = (g: string) => {
    setGeraet(g);
    if (kombi && tk && !nameVonHand) setName(vorschlag(tk, g));
  };
  return (
    <EditSheet title={start ? "Übung bearbeiten" : "Eigene Übung"} open={offen} onClose={onClose} onSave={() => onSave({ name, geraet, muskeln, notiz, technik: kombi ? tk : null })} canSave={name.trim().length > 0 && (!kombi || !!tk)} saveLabel={start ? "Speichern" : "Hinzufügen"} onDelete={onDelete} deleteQuestion="Diese Übung löschen?">
      <ChipWahl label="Art" optionen={[{ key: "einzeln", label: "Einzeln" }, { key: "kombi", label: "Kombi" }]} gewaehlt={[kombi ? "kombi" : "einzeln"]} onChange={(g) => { const k = g[0] === "kombi"; setKombi(k); if (!k) setTk(null); }} />
      {kombi && (
        <>
          <span className="eyebrow">Technik (Grundschule)</span>
          <select className="input" value={tk ?? ""} onChange={(e) => technikWaehlen(e.target.value || null)} aria-label="Technik">
            <option value="">Technik wählen</option>
            {TECHNIKEN.filter((t) => t.gruppe !== "Stände").map((t) => <option key={t.key} value={t.key}>{t.name} · {t.de.split(" · ")[0]}</option>)}
          </select>
        </>
      )}
      <input className="input" value={name} onChange={(e) => { setName(e.target.value); setNameVonHand(true); }} placeholder="Name" aria-label="Name der Übung" />
      <span className="eyebrow">Gerät</span>
      <ChipWahl label="Gerät" optionen={[...GERAETE.map((g) => ({ key: g.key, label: g.label })), { key: "sonstiges", label: "Sonstiges" }]} gewaehlt={[geraet]} onChange={(g) => g[0] && geraetWaehlen(g[0])} />
      <span className="eyebrow">Muskelgruppen</span>
      <ChipWahl mehrfach label="Muskelgruppen" optionen={Object.entries(MUSKELN).map(([k, l]) => ({ key: k, label: l }))} gewaehlt={muskeln} onChange={setMuskeln} />
      <textarea className="input" rows={2} value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="Notiz (optional)" aria-label="Notiz" />
    </EditSheet>
  );
}

type Vorlage = { id: string; name: string; items: Record<string, unknown>[] };

// Übung mit Sätzen, Wiederholungen und Gewicht in eine Vorlage des Krafttrainings legen (oder eine neue)
function ZumPlan({ name, kb }: { name: string; kb: boolean }) {
  const [vorlagen, setVorlagen] = useState<Vorlage[]>([]);
  const [ziel, setZiel] = useState("neu");
  const [neuName, setNeuName] = useState("");
  const [saetze, setSaetze] = useState("3");
  const [wdh, setWdh] = useState("10");
  const [kg, setKg] = useState(kb ? "8" : "10");
  const [paar, setPaar] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    (async () => {
      const { data } = await sb.from("workout_templates").select("id, name, items").order("created_at", { ascending: false }).limit(20);
      const v = (data ?? []) as Vorlage[];
      setVorlagen(v);
      if (v[0]) setZiel(v[0].id);
      // Werte vom letzten Mal vorbelegen
      const { data: s } = await sb.from("workout_sets").select("workout_id, set_no, weight_kg, reps, pair").eq("exercise", name).not("done_at", "is", null).order("done_at", { ascending: false }).limit(20);
      const rows = (s ?? []) as { workout_id: string; weight_kg: number; reps: number; pair: boolean }[];
      if (rows.length) {
        const letzte = rows.filter((r) => r.workout_id === rows[0].workout_id);
        setSaetze(String(letzte.length));
        setWdh(String(rows[0].reps));
        setKg(String(Number(rows[0].weight_kg)).replace(".", ","));
        setPaar(rows[0].pair);
      }
    })();
  }, [name]);

  const num = (v: string) => parseFloat(v.replace(",", ".")) || 0;
  const hinzu = async () => {
    const sb = supabase();
    if (!sb) return;
    setBusy(true);
    setMsg("");
    const eintrag = { exercise: name, sets: Math.max(1, Math.round(num(saetze))), reps: Math.max(1, Math.round(num(wdh))), kg: num(kg), pair: kb && paar, rest_s: null };
    const v = vorlagen.find((x) => x.id === ziel);
    const { error } = v
      ? await sb.from("workout_templates").update({ items: [...v.items, eintrag] }).eq("id", v.id)
      : await sb.from("workout_templates").insert({ name: neuName.trim() || "Meine Einheit", items: [eintrag] });
    setBusy(false);
    if (error) return setMsg(error.message.includes("workout_templates") ? "Die Tabellen für das Krafttraining fehlen noch." : "Speichern fehlgeschlagen: " + error.message);
    setMsg(v ? `Zu „${v.name}“ hinzugefügt.` : "Neue Vorlage angelegt.");
    if (!v) {
      const { data } = await sb.from("workout_templates").select("id, name, items").order("created_at", { ascending: false }).limit(20);
      const l = (data ?? []) as Vorlage[];
      setVorlagen(l);
      if (l[0]) setZiel(l[0].id);
      setNeuName("");
    }
  };

  return (
    <div className="stack">
      <span className="eyebrow">Zum Plan hinzufügen</span>
      <ChipWahl label="Vorlage" optionen={[...vorlagen.map((v) => ({ key: v.id, label: v.name })), { key: "neu", label: "Neue Vorlage" }]} gewaehlt={[ziel]} onChange={(g) => g[0] && setZiel(g[0])} />
      {ziel === "neu" && <input className="input" value={neuName} onChange={(e) => setNeuName(e.target.value)} placeholder="Name der Vorlage" aria-label="Name der Vorlage" />}
      <div className="chips">
        <label className="meta">Sätze<input className="input" inputMode="numeric" value={saetze} onChange={(e) => setSaetze(e.target.value)} aria-label="Sätze" /></label>
        <label className="meta">Wdh.<input className="input" inputMode="numeric" value={wdh} onChange={(e) => setWdh(e.target.value)} aria-label="Wiederholungen" /></label>
        <label className="meta">kg<input className="input" inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} aria-label="Gewicht in Kilogramm" /></label>
      </div>
      {kb && <button type="button" className="pill" aria-pressed={paar} onClick={() => setPaar(!paar)}>Zwei Kettlebells</button>}
      <button type="button" className="btn btn-dark" disabled={busy} onClick={hinzu}>Zum Plan hinzufügen</button>
      {msg && <span className="meta" role="status">{msg}</span>}
    </div>
  );
}
