"use client";

// Fokusansicht für Bouldern und Ausdauer (Konzept app-schlank, 4.2): Vollbild ohne Leiste und Wetterszene.
// Start, Zeit, Ende, Anstrengung. Beim Bouldern zusätzlich Grad und Ergebnis je Boulder.
// Die Einheit wird beim Beenden in planned_sessions abgelegt (Plan-Einheit erledigt oder neue erledigte Einheit);
// Puls kommt später von Garmin und wird wie bisher ohne Doppelung zusammengeführt.

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ChipWahl from "@/components/ui/ChipWahl";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { announceNewData } from "@/lib/refresh";
import { GRADES, SPORTS, type Climb, type Sport } from "@/lib/training";

const KEY = "fokus-aktiv";
type Lauf = { sport: Sport; plan: string | null; start: number; label: string | null };

export const fokusLaeuft = (): Lauf | null => {
  try {
    const v = localStorage.getItem(KEY);
    return v ? (JSON.parse(v) as Lauf) : null;
  } catch {
    return null;
  }
};
const speichern = (l: Lauf | null) => {
  try {
    if (l) localStorage.setItem(KEY, JSON.stringify(l));
    else localStorage.removeItem(KEY);
  } catch {
    // ohne Speicher läuft die Einheit nur in dieser Sitzung
  }
};

const RESULTS: [Climb["result"], string][] = [["flash", "Flash"], ["top", "Top"], ["versuch", "Versuch"]];
const uhr = (s: number) => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ":" : ""}${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function FokusEinheit() {
  const sb = supabase();
  const router = useRouter();
  const q = useSearchParams();
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [bereit, setBereit] = useState(false);
  const [jetzt, setJetzt] = useState(Date.now());
  const [abschluss, setAbschluss] = useState(false);
  const [anstrengung, setAnstrengung] = useState<number | null>(null);
  const [grad, setGrad] = useState("5");
  const [ergebnis, setErgebnis] = useState<Climb["result"]>("top");
  const [boulder, setBoulder] = useState<{ id: string; grade: string; result: string }[]>([]);
  const [fehler, setFehler] = useState("");

  useEffect(() => {
    const l = fokusLaeuft();
    if (l) setLauf(l);
    else {
      const sport = (q.get("sport") as Sport) in SPORTS ? (q.get("sport") as Sport) : "ausdauer";
      const neu: Lauf = { sport, plan: q.get("plan"), start: Date.now(), label: q.get("label") };
      speichern(neu);
      setLauf(neu);
    }
    setBereit(true);
  }, [q]);
  useEffect(() => {
    const t = setInterval(() => setJetzt(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const laden = useCallback(async () => {
    if (!sb || !lauf || lauf.sport !== "klettern") return;
    const { data } = await sb.from("climbs").select("id, grade, result").eq("day", isoDay(new Date(lauf.start))).gte("created_at", new Date(lauf.start).toISOString()).order("created_at");
    setBoulder((data ?? []) as { id: string; grade: string; result: string }[]);
  }, [sb, lauf]);
  useEffect(() => { laden(); }, [laden]);

  if (!sb || !bereit || !lauf) return null;
  const name = lauf.label || SPORTS[lauf.sport].label;
  const sek = Math.max(0, Math.round((jetzt - lauf.start) / 1000));
  const minuten = Math.max(1, Math.round(sek / 60));

  const boulderEintragen = async () => {
    const { error } = await sb.from("climbs").insert({ day: isoDay(), grade: grad, result: ergebnis });
    setFehler(error ? "Das hat nicht geklappt: " + error.message : "");
    laden();
  };
  const boulderWeg = async (id: string) => {
    await sb.from("climbs").delete().eq("id", id);
    laden();
  };

  const verwerfen = () => {
    speichern(null);
    router.replace("/training");
  };
  const fertig = async () => {
    const tag = isoDay(new Date(lauf.start));
    const werte = { status: "erledigt", duration_min: minuten, rpe: anstrengung };
    const zeit = new Date(lauf.start).toTimeString().slice(0, 5);
    const { error } = lauf.plan
      ? await sb.from("planned_sessions").update(werte).eq("id", lauf.plan)
      : await sb.from("planned_sessions").insert({ ...werte, day: tag, time: zeit, sport: lauf.sport, source: "eigen", sport_label: lauf.label });
    if (error) return setFehler("Speichern hat nicht geklappt: " + error.message);
    speichern(null);
    announceNewData();
    router.replace("/training");
  };

  return (
    <div className="fokus" role="main">
      {abschluss ? (
        <>
          <section className="card">
            <div className="card-row"><h2>Geschafft</h2><span className="meta">{name}</span></div>
            <div className="kraft-zahlen">
              <div><span className="eyebrow">Dauer</span><strong className="value-big">{minuten} min</strong></div>
              {lauf.sport === "klettern" && <div><span className="eyebrow">Boulder</span><strong className="value-big">{boulder.length}</strong></div>}
            </div>
          </section>
          <section className="card">
            <h2>Wie anstrengend war das Training?</h2>
            <div className="kraft-skala" role="radiogroup" aria-label="Anstrengung von 1 bis 10">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={anstrengung === n} className="pill" onClick={() => setAnstrengung(n)}>{n}</button>
              ))}
            </div>
            <span className="meta">1 = sehr leicht, 10 = nichts ging mehr</span>
          </section>
          {fehler && <p className="alert" role="alert">{fehler}</p>}
          <div className="footer-links left">
            <button type="button" className="btn btn-dark" onClick={fertig}>Fertig</button>
            <button type="button" className="btn btn-link" onClick={() => setAbschluss(false)}>Zurück</button>
          </div>
        </>
      ) : (
        <>
          <div className="fokus-zeit">
            <span className="eyebrow">{name}</span>
            <strong className="fokus-uhr">{uhr(sek)}</strong>
          </div>
          {lauf.sport === "klettern" && (
            <section className="card">
              <h2>Boulder eintragen</h2>
              <ChipWahl label="Schwierigkeit" optionen={GRADES.map((g) => ({ key: g, label: g }))} gewaehlt={[grad]} onChange={(g) => g[0] && setGrad(g[0])} />
              <ChipWahl label="Ergebnis" optionen={RESULTS.map(([k, l]) => ({ key: k, label: l }))} gewaehlt={[ergebnis]} onChange={(g) => g[0] && setErgebnis(g[0] as Climb["result"])} />
              <button type="button" className="btn btn-dark" onClick={boulderEintragen}>{grad} · {RESULTS.find(([k]) => k === ergebnis)?.[1]} eintragen</button>
              {boulder.length > 0 && (
                <div className="pills wrap">
                  {boulder.map((c) => (
                    <button key={c.id} type="button" className={c.result === "versuch" ? "pill pill-sm" : "pill pill-sm pill-done"} onClick={() => boulderWeg(c.id)} aria-label={`${c.grade} ${c.result} entfernen`}>
                      {c.grade} · {c.result === "flash" ? "Flash" : c.result === "top" ? "Top" : "Versuch"} ×
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
          {fehler && <p className="alert" role="alert">{fehler}</p>}
          <div className="fokus-unten">
            <button type="button" className="btn btn-dark" onClick={() => setAbschluss(true)}>Beenden</button>
            <button type="button" className="btn btn-link" onClick={verwerfen}>Abbrechen</button>
          </div>
        </>
      )}
    </div>
  );
}
