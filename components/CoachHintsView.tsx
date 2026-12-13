"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import PageHead from "@/components/PageHead";
import CoachReiter from "@/components/CoachReiter";
import type { CoachHinweis } from "@/lib/hinweise";
import { ART_LABEL } from "@/components/heute/HinweisKarte";

type Msg = { role: "user" | "assistant"; content: string; created_at: string };
type Hint = { at: string; question: string; answer: string };

const SEEN_KEY = "hc_hints_seen";
const PAGE = 100;

// Alle Antworten des Coachs als Liste, neueste zuerst, auch bereits gesehene.
// „Neu“ heißt: seit dem letzten Besuch dieser Seite.
export default function CoachHintsView() {
  const [hints, setHints] = useState<Hint[]>([]);
  const [more, setMore] = useState(false);
  const [seen, setSeen] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"antworten" | "mitteilungen">("antworten");
  const [mitt, setMitt] = useState<CoachHinweis[]>([]);

  // Gespeicherte Mitteilungen des Coachs (auch erledigte), neueste zuerst
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.from("coach_hinweise")
      .select("id, art, bereich, wichtigkeit, titel, text, ursache, erstellt_am, gueltig_bis, gelesen_am, erledigt_am")
      .order("erstellt_am", { ascending: false })
      .limit(100)
      .then(({ data, error: e }) => {
        if (!e) setMitt((data ?? []) as CoachHinweis[]);
      });
  }, []);

  const load = async (before?: string) => {
    const sb = supabase();
    if (!sb) return;
    let q = sb.from("coach_messages").select("role, content, created_at").order("created_at", { ascending: false }).limit(PAGE);
    if (before) q = q.lt("created_at", before);
    const { data, error: e } = await q;
    if (e) {
      setError("Hinweise konnten nicht geladen werden: " + e.message);
      return;
    }
    const rows = (data ?? []) as Msg[];
    const list: Hint[] = [];
    // Neueste zuerst: jede Antwort bekommt die Frage direkt davor
    rows.forEach((m, i) => {
      if (m.role !== "assistant") return;
      const prev = rows[i + 1];
      list.push({ at: m.created_at, answer: m.content, question: prev?.role === "user" ? prev.content : "" });
    });
    setHints((h) => (before ? [...h, ...list] : list));
    setMore(rows.length === PAGE);
  };

  useEffect(() => {
    try {
      setSeen(localStorage.getItem(SEEN_KEY) ?? "");
      localStorage.setItem(SEEN_KEY, new Date().toISOString());
    } catch {
      // nichts zu tun
    }
    load();
  }, []);

  const q = query.trim().toLowerCase();
  const shown = q ? hints.filter((h) => (h.question + " " + h.answer).toLowerCase().includes(q)) : hints;
  const fresh = hints.filter((h) => seen && h.at > seen).length;

  return (
    <>
      <PageHead title="Hinweise" sub={fresh ? `${fresh} neu seit deinem letzten Besuch` : undefined} />
      <CoachReiter aktiv="/coach/hinweise" />
      {error && <p className="alert">{error}</p>}
      <div className="segmented segmented-tabs">
        <button type="button" aria-pressed={tab === "antworten"} onClick={() => setTab("antworten")}>Antworten</button>
        <button type="button" aria-pressed={tab === "mitteilungen"} onClick={() => setTab("mitteilungen")}>Mitteilungen</button>
      </div>
      {tab === "mitteilungen" && (
        <>
          {!mitt.length && (
            <section className="card">
              <h2>Noch keine Mitteilungen</h2>
            </section>
          )}
          {mitt.map((h) => (
            <section key={h.id} className="card hinweis" data-art={h.art} data-bereich={h.bereich}>
              <div className="card-row">
                <span className="meta">{new Date(h.erstellt_am).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {ART_LABEL[h.art] ?? "Hinweis"}</span>
                {h.erledigt_am && <span className="pill pill-sm">Verstanden</span>}
              </div>
              <p className="row-strong">{h.titel}</p>
              <p className="hint-text">{h.text}</p>
            </section>
          ))}
        </>
      )}
      {tab === "antworten" && <input className="input" type="search" placeholder="Suchen, z. B. Kettlebell" aria-label="Hinweise durchsuchen" value={query} onChange={(e) => setQuery(e.target.value)} />}
      {tab === "antworten" && !hints.length && !error && (
        <section className="card">
          <h2>Noch keine Hinweise</h2>
          <p>Sobald du dem Coach eine Frage stellst, steht seine Antwort hier.</p>
          <Link href="/coach" className="btn btn-dark">Coach öffnen</Link>
        </section>
      )}
      {tab === "antworten" && shown.map((h) => (
        <section key={h.at} className="card">
          <div className="card-row">
            <span className="meta">{new Date(h.at).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            {seen && h.at > seen && <span className="pill pill-sm">Neu</span>}
          </div>
          {h.question && <p className="row-strong">{h.question}</p>}
          <p className="hint-text">{h.answer}</p>
        </section>
      ))}
      {tab === "antworten" && more && !q && (
        <button type="button" className="btn btn-soft" onClick={() => load(hints[hints.length - 1]?.at)}>
          Ältere laden
        </button>
      )}
    </>
  );
}
