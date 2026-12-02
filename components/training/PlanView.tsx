"use client";

// Coach-Trainingsplan (Paket E): fünf Fragen, Plan als Vorschlag mit „Warum?“, Änderungen per Tipp oder Wunsch.
// Der Coach schlägt vor, gespeichert wird erst nach „Annehmen“. Krankheit und Verletzungen pausieren Einheiten.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PageHead from "@/components/PageHead";
import ChipWahl from "@/components/ui/ChipWahl";
import { supabase } from "@/lib/supabase";
import { isoDay } from "@/lib/dates";
import { useCoachPrefs } from "@/lib/prefs";
import type { Illness, Injury } from "@/lib/health";
import { announceNewData } from "@/lib/refresh";
import { KATALOG, STANDARD_FAVORITEN } from "@/lib/sportKatalog";
import { healthEffect, WEEKDAY_LABELS } from "@/lib/training";
import { DAUERN, WOCHEN, ZIELE, einheitTag, inKalender, ladePlan, planErstellen, speicherePlan, sportCore, sportLabel, type PlanAntworten, type TrainingPlan } from "@/lib/trainingsplan";
import Icon from "@/components/ui/Icon";

const TAGE = WEEKDAY_LABELS.map((l, i) => ({ key: String(i + 1), label: l }));
const kurz = (day: string) => new Date(day + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });

export default function PlanView() {
  const coach = useCoachPrefs();
  const [plan, setPlan] = useState<TrainingPlan | null>(null);
  const [entwurf, setEntwurf] = useState<TrainingPlan | null>(null);
  const [laedt, setLaedt] = useState(true);
  const [favs, setFavs] = useState<string[]>(STANDARD_FAVORITEN);
  const [ziel, setZiel] = useState<string[]>([]);
  const [tage, setTage] = useState<string[]>([]);
  const [dauer, setDauer] = useState<string[]>(["45"]);
  const [wahlFav, setWahlFav] = useState<string[]>([]);
  const [wochen, setWochen] = useState<string[]>(["8"]);
  const [einschr, setEinschr] = useState("");
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  const [info, setInfo] = useState("");
  const [wunsch, setWunsch] = useState("");
  const [offen, setOffen] = useState<string | null>(null);
  const [illness, setIllness] = useState<Illness | null>(null);
  const [injuries, setInjuries] = useState<Injury[]>([]);

  useEffect(() => {
    const sb = supabase();
    if (!sb) return setLaedt(false);
    (async () => {
      const [{ plan: p, favoriten }, il, inj] = await Promise.all([ladePlan(sb), sb.from("illnesses").select("*").is("ended_on", null).limit(1), sb.from("injuries").select("*").is("ended_on", null)]);
      setPlan(p);
      if (favoriten.length) setFavs(favoriten);
      if (p) {
        setZiel([p.antworten.ziel]);
        setTage(p.antworten.tage.map(String));
        setDauer([String(p.antworten.dauer)]);
        setWahlFav(p.antworten.favoriten);
        setWochen([String(p.antworten.wochen)]);
        setEinschr(p.antworten.einschraenkung);
      }
      setIllness(((il.data ?? []) as Illness[])[0] ?? null);
      setInjuries((inj.data ?? []) as Injury[]);
      setLaedt(false);
    })();
  }, []);

  const favOptionen = useMemo(() => favs.map((k) => KATALOG.find((x) => x.key === k)).filter((x): x is (typeof KATALOG)[number] => !!x).map((x) => ({ key: x.key, label: x.label })), [favs]);
  const antworten = (): PlanAntworten => ({ ziel: ziel[0], tage: tage.map(Number).sort(), dauer: Number(dauer[0]), favoriten: wahlFav, einschraenkung: einschr, wochen: Number(wochen[0]) });
  const bereit = ziel.length === 1 && tage.length > 0 && dauer.length === 1 && wochen.length === 1;

  const erstellen = async (w?: string) => {
    const sb = supabase();
    if (!sb || busy) return;
    setBusy(true);
    setFehler("");
    setInfo("");
    try {
      const alt = entwurf ?? plan ?? undefined;
      const neu = await planErstellen(sb, w && alt ? alt.antworten : antworten(), w, alt);
      setEntwurf(neu);
      setWunsch("");
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const annehmen = async () => {
    const sb = supabase();
    if (!sb || !entwurf) return;
    const neu = { ...entwurf, vorschlag: false };
    const { error } = await speicherePlan(sb, neu);
    if (error) return setFehler("Das hat nicht geklappt: " + error.message);
    setPlan(neu);
    setEntwurf(null);
    setInfo("Plan gespeichert.");
  };
  const verwerfen = () => {
    setEntwurf(null);
    setFehler("");
  };
  const loeschen = async () => {
    const sb = supabase();
    if (!sb || !window.confirm("Diesen Plan löschen? Bereits eingetragene Einheiten im Kalender bleiben.")) return;
    await speicherePlan(sb, null);
    setPlan(null);
    setInfo("");
  };
  const kalender = async () => {
    const sb = supabase();
    const p = plan;
    if (!sb || !p) return;
    const r = await inKalender(sb, p);
    setFehler(r.fehler ? "Das hat nicht geklappt: " + r.fehler : "");
    setInfo(r.fehler ? "" : r.n ? `${r.n} Einheiten im Kalender. Schon vorhandene bleiben unverändert.` : "Keine kommenden Einheiten.");
    announceNewData();
  };

  const zeige = entwurf ?? plan;
  const heute = isoDay();

  return (
    <>
      <Link href="/training" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Training</Link>
      <PageHead title="Trainingsplan" tone="training" />
      {!supabase() && <p className="alert">Keine Verbindung.</p>}
      {fehler && <p className="alert" role="alert">{fehler}</p>}
      {info && <p className="hint" role="status">{info}</p>}
      {!coach.on && <p className="hint">Der Coach ist ausgeschaltet. <Link href="/einstellungen">In den Einstellungen einschalten</Link></p>}

      {zeige && (
        <section className="card" aria-label="Plan">
          <div className="card-row">
            <h2>{zeige.antworten.wochen} Wochen · {ZIELE.find((z) => z.key === zeige.antworten.ziel)?.label}</h2>
            {zeige.vorschlag && <span className="chip chip-warn">Vorschlag</span>}
          </div>
          {zeige.hinweis && <p>{zeige.hinweis}</p>}
          {zeige.wochen.map((w) => {
            const mo = einheitTag(zeige.start, w.nr, 1);
            const aktuell = heute >= mo && heute <= einheitTag(zeige.start, w.nr, 7);
            return (
              <details key={w.nr} className="plan-woche" open={aktuell || (!plan && w.nr === 1) || w.nr === 1}>
                <summary>
                  <b>Woche {w.nr}</b> <span className="plan-sub">ab {kurz(mo)}{w.fokus ? " · " + w.fokus : ""}</span>
                </summary>
                <ul className="plan-liste">
                  {w.einheiten.map((e) => {
                    const day = einheitTag(zeige.start, w.nr, e.tag);
                    const eff = healthEffect(sportCore(e.sport), day, illness, injuries);
                    const id = `${w.nr}-${e.tag}`;
                    return (
                      <li key={id} className={"plan-einheit" + (eff?.kind === "pause" || eff?.kind === "gesperrt" ? " plan-pause" : "")}>
                        <div className="plan-zeile">
                          <span className="plan-tag">{WEEKDAY_LABELS[e.tag - 1]} {kurz(day)}</span>
                          <b>{sportLabel(e.sport)}</b>
                          <span className="plan-sub">{e.min} Min{e.leicht ? " · leicht" : ""}</span>
                          {e.warum && (
                            <button type="button" className="btn-link" aria-expanded={offen === id} onClick={() => setOffen(offen === id ? null : id)}>Warum?</button>
                          )}
                        </div>
                        {eff && <p className="plan-sub">{eff.text}</p>}
                        {offen === id && <p className="plan-warum">{e.warum}</p>}
                      </li>
                    );
                  })}
                </ul>
              </details>
            );
          })}

          {entwurf ? (
            <div className="stack">
              <button type="button" className="btn btn-primary" onClick={annehmen} disabled={busy}>Plan annehmen</button>
              <button type="button" className="btn btn-soft" onClick={verwerfen} disabled={busy}>Verwerfen</button>
            </div>
          ) : (
            <div className="stack">
              <button type="button" className="btn btn-primary" onClick={kalender}>In den Kalender übernehmen</button>
              <button type="button" className="btn btn-soft" onClick={loeschen}>Plan löschen</button>
            </div>
          )}
        </section>
      )}

      {zeige && coach.on && (
        <section className="card" aria-label="Änderung wünschen">
          <h2>Änderung wünschen</h2>
          <textarea className="input" rows={2} maxLength={300} value={wunsch} onChange={(e) => setWunsch(e.target.value)} placeholder="z. B. Mittwoch lieber frei, mehr Mobility" aria-label="Änderungswunsch" />
          <button type="button" className="btn btn-soft btn-44" disabled={busy || !wunsch.trim()} onClick={() => erstellen(wunsch)}>{busy ? "Der Coach plant …" : "Plan anpassen"}</button>
        </section>
      )}

      {!zeige && !laedt && (
        <section className="card" aria-label="Fragen">
          <h2>Dein Plan</h2>
          <h3>Ziel</h3>
          <ChipWahl label="Ziel" optionen={ZIELE} gewaehlt={ziel} onChange={setZiel} />
          <h3>Tage, an denen du trainieren kannst</h3>
          <ChipWahl label="Tage" mehrfach optionen={TAGE} gewaehlt={tage} onChange={setTage} />
          <h3>Dauer je Einheit</h3>
          <ChipWahl label="Dauer" optionen={DAUERN.map((d) => ({ key: String(d), label: `${d} Min` }))} gewaehlt={dauer} onChange={setDauer} />
          <h3>Was du gern machst</h3>
          <ChipWahl label="Lieblingssportarten" mehrfach optionen={favOptionen} gewaehlt={wahlFav} onChange={setWahlFav} />
          <h3>Einschränkungen</h3>
          <textarea className="input" rows={2} maxLength={300} value={einschr} onChange={(e) => setEinschr(e.target.value)} placeholder="z. B. Knie, wenig Zeit am Wochenende" aria-label="Einschränkungen" />
          <h3>Länge</h3>
          <ChipWahl label="Wochen" optionen={WOCHEN.map((w) => ({ key: String(w), label: `${w} Wochen` }))} gewaehlt={wochen} onChange={setWochen} />
          <button type="button" className="btn btn-primary" disabled={!bereit || busy || !coach.on} onClick={() => erstellen()}>{busy ? "Der Coach plant …" : "Plan vorschlagen"}</button>
        </section>
      )}
    </>
  );
}
