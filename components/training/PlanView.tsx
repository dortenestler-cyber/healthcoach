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
import { WEEKDAY_LABELS } from "@/lib/training";
import { DAUERN, WOCHEN, ZIELE, aktuelleWoche, einheitTag, entlastungsWochen, inKalender, kalenderNachziehen, ladePlan, mitWoche, planErstellen, speicherePlan, unterschiede, wocheAnpassen, zielKeys, zielLabels, type PlanAntworten, type PlanWoche, type TrainingPlan } from "@/lib/trainingsplan";
import Icon from "@/components/ui/Icon";
import PlanBlatt, { Vorschau } from "@/components/training/PlanBlatt";
import PlanVorschlagKarte from "@/components/training/PlanVorschlagKarte";
import type { Data } from "@/lib/insights";
import { PlanKalender, PlanZeitstrahl, WochenBalken, tagInfoText, type Auswahl } from "@/components/training/PlanDarstellung";
import { PHASE4_LABEL } from "@/components/zyklus/CycleRing";
import { loadInsightData } from "@/lib/insightData";
import type { Diary } from "@/lib/insights";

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
  const [ansicht, setAnsicht] = useState<"strahl" | "kalender">("strahl");
  const [woche, setWoche] = useState(1);
  const [auswahl, setAuswahl] = useState<Auswahl | null>(null);
  const [diary, setDiary] = useState<Diary[]>([]);
  const [tagesdaten, setTagesdaten] = useState<Data | null>(null);
  const [pruefung, setPruefung] = useState<{ woche: PlanWoche; satz: string } | null>(null);
  const [illness, setIllness] = useState<Illness | null>(null);
  const [injuries, setInjuries] = useState<Injury[]>([]);

  useEffect(() => {
    try {
      const a = window.localStorage.getItem("planAnsicht");
      if (a === "kalender" || a === "strahl") setAnsicht(a);
    } catch {
      // ohne Speicher bleibt der Zeitstrahl
    }
    loadInsightData().then((d) => { setTagesdaten(d); setDiary(d?.diary ?? []); }).catch(() => {});
  }, []);

  useEffect(() => {
    const sb = supabase();
    if (!sb) return setLaedt(false);
    (async () => {
      const [{ plan: p, favoriten }, il, inj] = await Promise.all([ladePlan(sb), sb.from("illnesses").select("*").is("ended_on", null).limit(1), sb.from("injuries").select("*").is("ended_on", null)]);
      setPlan(p);
      if (p) setWoche(aktuelleWoche(p));
      if (favoriten.length) setFavs(favoriten);
      if (p) {
        setZiel(zielKeys(p.antworten));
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
  const antworten = (): PlanAntworten => ({ ziel: ziel[0], ziele: ziel, tage: tage.map(Number).sort(), dauer: Number(dauer[0]), favoriten: wahlFav, einschraenkung: einschr, wochen: Number(wochen[0]) });
  const bereit = ziel.length > 0 && tage.length > 0 && dauer.length === 1 && wochen.length === 1;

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

  const waehleAnsicht = (a: "strahl" | "kalender") => {
    setAnsicht(a);
    try {
      window.localStorage.setItem("planAnsicht", a);
    } catch {
      // egal
    }
  };
  const uebernehmenWoche = async (neu: PlanWoche) => {
    const sb = supabase();
    const basis = entwurf ?? plan;
    if (!sb || !basis) return;
    const geaendert = mitWoche(basis, neu);
    if (entwurf) return setEntwurf(geaendert);
    const { error } = await speicherePlan(sb, geaendert);
    if (error) throw new Error("Das hat nicht geklappt: " + error.message);
    await kalenderNachziehen(sb, basis, geaendert, neu.nr);
    setPlan(geaendert);
    announceNewData();
  };

  const pruefen = async () => {
    const sb = supabase();
    if (!sb || !plan || busy) return;
    const nr = aktuelleWoche(plan);
    setBusy(true);
    setFehler("");
    try {
      const wunsch = "Prüfe diese Woche anhand der Zusammenfassung von heute (Schlaf, Erholung, Zyklusphase, Symptome, Krankheit, Verletzungen). Ändere nur, wenn es nötig ist. Sonst gib die Woche unverändert zurück und sag in einem Satz, dass der Plan passt.";
      setPruefung(await wocheAnpassen(sb, plan, nr, wunsch, tagInfoText(plan, nr, diary)));
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const pruefungUebernehmen = async () => {
    if (!pruefung) return;
    try {
      await uebernehmenWoche(pruefung.woche);
      setPruefung(null);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
    }
  };

  const zeige = entwurf ?? plan;
  const entlastet = zeige ? [...entlastungsWochen(zeige)] : [];
  const heute = isoDay();

  return (
    <>
      <Link href="/training" className="back-link kal-zurueck"><Icon name="zurueck" size={16} /> Training</Link>
      <PageHead title="Trainingsplan" tone="training" />
      {!supabase() && <p className="alert">Keine Verbindung.</p>}
      {fehler && <p className="alert" role="alert">{fehler}</p>}
      {info && <p className="hint" role="status">{info}</p>}
      {!coach.on && <p className="hint">Der Coach ist ausgeschaltet. <Link href="/einstellungen">In den Einstellungen einschalten</Link></p>}

      {plan && !entwurf && coach.on && (
        <PlanVorschlagKarte data={tagesdaten} onAngenommen={() => { const sb = supabase(); if (sb) ladePlan(sb).then((r) => { setPlan(r.plan); announceNewData(); }); }} onAnders={(w, t) => { setWoche(w); setAuswahl({ woche: w, tag: t }); }} />
      )}

      {plan && !entwurf && coach.on && (
        <section className="card plan-pruefen" aria-label="Coach prüft den Plan">
          <div className="card-row">
            <h2>Passt der Plan zu heute?</h2>
            {pruefung && unterschiede(plan.wochen.find((w) => w.nr === pruefung.woche.nr)!, pruefung.woche).length > 0 && <span className="chip chip-warn">Vorschlag</span>}
          </div>
          {!pruefung ? (
            <button type="button" className="btn btn-soft btn-44" disabled={busy} onClick={pruefen}>{busy ? "Der Coach prüft …" : "Woche vom Coach prüfen lassen"}</button>
          ) : (
            <>
              {pruefung.satz && <div className="plan-coach"><span className="plan-coach-kopf" aria-hidden="true"><Icon name="puls" size={16} /></span><p>{pruefung.satz}</p></div>}
              <Vorschau plan={plan} woche={pruefung.woche.nr} diffs={unterschiede(plan.wochen.find((w) => w.nr === pruefung.woche.nr)!, pruefung.woche)} />
              <div className="stack">
                {unterschiede(plan.wochen.find((w) => w.nr === pruefung.woche.nr)!, pruefung.woche).length > 0 && <button type="button" className="btn btn-primary" onClick={pruefungUebernehmen}>Übernehmen</button>}
                <button type="button" className="btn btn-soft" onClick={() => setPruefung(null)}>Nicht jetzt</button>
              </div>
            </>
          )}
        </section>
      )}

      {zeige && (
        <section className="card" aria-label="Plan">
          <div className="card-row">
            <h2>{zeige.antworten.wochen} Wochen · {zielLabels(zeige.antworten)}</h2>
            {zeige.vorschlag && <span className="chip chip-warn">Vorschlag</span>}
          </div>
          {zeige.hinweis && <div className="plan-coach"><span className="plan-coach-kopf" aria-hidden="true"><Icon name="puls" size={16} /></span><p>{zeige.hinweis}</p></div>}
          <div className="segmented plan-ansicht" role="group" aria-label="Darstellung">
            <button type="button" aria-pressed={ansicht === "strahl"} onClick={() => waehleAnsicht("strahl")}>Zeitstrahl</button>
            <button type="button" aria-pressed={ansicht === "kalender"} onClick={() => waehleAnsicht("kalender")}>Kalender</button>
          </div>
        </section>
      )}

      {zeige && ansicht === "strahl" && (
        <>
          <section className="card" aria-label="Wochen">
            <h2>{entlastet.length ? `Woche ${entlastet.join(" und ")} ${entlastet.length > 1 ? "entlasten" : "entlastet"}` : "Dein Plan nach Wochen"}</h2>
            <WochenBalken plan={zeige} diary={diary} woche={woche} onWoche={setWoche} />
          </section>
          <section className="card" aria-label={`Woche ${woche}`}>
            <h2>Woche {woche} <span className="plan-sub">ab {kurz(einheitTag(zeige.start, woche, 1))}{zeige.wochen.find((w) => w.nr === woche)?.fokus ? " · " + zeige.wochen.find((w) => w.nr === woche)?.fokus : ""}</span></h2>
            <PlanZeitstrahl plan={zeige} diary={diary} woche={woche} auswahl={auswahl} onPick={setAuswahl} gesundheit={{ illness, injuries }} />
          </section>
        </>
      )}
      {zeige && ansicht === "kalender" && (
        <section className="card" aria-label="Kalender">
          <h2>{entlastet.length ? `Woche ${entlastet.join(" und ")} ${entlastet.length > 1 ? "entlasten" : "entlastet"}` : "Dein Plan auf einen Blick"}</h2>
          <PlanKalender plan={zeige} diary={diary} auswahl={auswahl} onPick={setAuswahl} gesundheit={{ illness, injuries }} />
          <div className="chips plan-key">
            {(["menstruation", "follikel", "eisprung", "luteal"] as const).map((p) => <span key={p} className={"chip plan-key-" + p}>{PHASE4_LABEL[p]}</span>)}
          </div>
        </section>
      )}

      {zeige && (
        <section className="card" aria-label="Aktionen">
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

      {zeige && (
        <PlanBlatt plan={zeige} diary={diary} auswahl={auswahl} coachAn={coach.on} onClose={() => setAuswahl(null)} onUebernehmen={uebernehmenWoche} />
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
          <ChipWahl label="Ziel" mehrfach optionen={ZIELE} gewaehlt={ziel} onChange={setZiel} />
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
