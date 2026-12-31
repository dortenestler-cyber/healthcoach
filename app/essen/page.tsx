"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay } from "@/lib/dates";
import styles from "./page.module.css";
import Access from "./Access";

type Macros = { kcal: number; protein: number };
type Entry = Macros & { id: string };
type Weight = { day: string; weight_kg: number | null };
const foods: Record<string, [number, number]> = {
  skyr: [63, 11],
  haferflocken: [370, 13],
  banane: [89, 1],
  apfel: [52, 0],
  magerquark: [67, 12],
  tofu: [140, 15],
  mandeln: [580, 21],
  vollkornbrot: [220, 8],
  milch: [64, 3],
  ei: [155, 13],
};
function estimate(text: string) {
  let kcal = 0,
    protein = 0;
  for (const part of text
    .toLowerCase()
    .trim()
    .split(/\s*(?:,|\+| und )\s*/)) {
    const m = /^(\d{1,4})\s*(?:g|gramm)\s+([a-z]+)$/.exec(part);
    if (!m || !Object.hasOwn(foods, m[2]) || !Number(m[1])) return null;
    const [k, p] = foods[m[2]];
    kcal += (Number(m[1]) * k) / 100;
    protein += (Number(m[1]) * p) / 100;
  }
  return { kcal: Math.round(kcal), protein: Math.round(protein) };
}
function mean(rows: Weight[], start: number, end: number) {
  const values = rows.filter(
    (r) =>
      r.day >= isoDay(daysAgo(end)) &&
      r.day <= isoDay(daysAgo(start)) &&
      r.weight_kg != null,
  );
  return values.length >= 3
    ? values.reduce((v, r) => v + Number(r.weight_kg), 0) / values.length
    : null;
}
async function resize(file: File) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 768 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}
export default function Food() {
  const [day, setDay] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [goals, setGoals] = useState<Macros | null>(null);
  const [weights, setWeights] = useState<Weight[]>([]);
  const [activity, setActivity] = useState("");
  const [text, setText] = useState(""),
    [photo, setPhoto] = useState("");
  const [draft, setDraft] = useState<Macros | null>(null);
  const [id, setId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [flags, setFlags] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  const sb = supabase();
  useEffect(() => {
    const refresh = () => setDay(isoDay());
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!day || !sb) return;
    let active = true;
    setReady(false);
    Promise.all([
      sb.from("food_log").select("id,kcal,protein").eq("day", day),
      sb.from("food_goals").select("kcal,protein").limit(1),
      sb
        .from("body_measurements")
        .select("day,weight_kg,pilot:day")
        .gte("day", isoDay(daysAgo(13))),
      sb
        .from("planned_sessions")
        .select("sport,status,pilot:day")
        .eq("day", day),
      sb
        .from("garmin_daily")
        .select("sleep_seconds,bb_max,pilot:day")
        .eq("day", day),
    ]).then(([e, g, w, t, s]) => {
      if (!active) return;
      if (e.error || g.error) {
        setMessage("Tagesdaten fehlen. Verbindung und Testdatenbank prüfen.");
        return;
      }
      setEntries(e.data);
      setGoals(g.data[0] ?? null);
      setWeights(w.data ?? []);
      const sleep = s.data?.[0];
      setActivity(
        [
          ...(t.data ?? []).map((r) => r.sport + " · " + r.status),
          sleep?.sleep_seconds &&
            "Schlaf " + (sleep.sleep_seconds / 3600).toFixed(1) + " h",
          sleep?.bb_max != null && "Body Battery max. " + sleep.bb_max,
        ]
          .filter(Boolean)
          .join(" · "),
      );
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [sb, day, revision]);
  const recent = mean(weights, 0, 6),
    prior = mean(weights, 7, 13),
    fortnight = mean(weights, 0, 13);
  const delta = recent !== null && prior !== null ? recent - prior : null;
  const total = entries.reduce(
    (a, e) => ({ kcal: a.kcal + e.kcal, protein: a.protein + e.protein }),
    { kcal: 0, protein: 0 },
  );
  function propose(m: Macros | null) {
    setDraft(m ?? { kcal: 0, protein: 0 });
    setMessage(
      m
        ? "Grobe Schätzung · bitte prüfen"
        : "Welche Menge? Gramm und Lebensmittel angeben oder Werte selbst eintragen.",
    );
  }
  async function analyse() {
    if (!sb || !photo) return;
    setBusy(true);
    try {
      const { data, error } = await sb.functions.invoke("meal-photo", {
        body: { consent: true, jpeg: photo.split(",")[1] },
      });
      if (
        error ||
        !Number.isInteger(data?.kcal) ||
        !Number.isInteger(data?.protein)
      )
        throw Error();
      propose({ kcal: data.kcal, protein: data.protein });
      if (data.uncertain)
        setMessage("Portion unklar. Stimmen Menge und Werte?");
      setPhoto("");
    } catch {
      setMessage("Fotoanalyse nicht verfügbar. Bitte Werte selbst eintragen.");
    } finally {
      setBusy(false);
    }
  }
  async function save(form: HTMLFormElement, goal: boolean) {
    if (!sb || busy || !ready || day !== isoDay()) return;
    const values = new FormData(form);
    const m = {
      kcal: Number(values.get("kcal")),
      protein: Number(values.get("protein")),
    };
    const uid = id || crypto.randomUUID();
    if (!goal) setId(uid);
    setBusy(true);
    const { error } = goal
      ? await sb.from("food_goals").upsert(m, { onConflict: "user_id" })
      : await sb
          .from("food_log")
          .upsert({ ...m, day, id: uid }, { onConflict: "user_id,id" });
    setBusy(false);
    if (error) {
      setMessage("Speichern unbestätigt. Bitte erneut versuchen.");
      return;
    }
    if (!goal) {
      setId("");
      setDraft(null);
      setPhoto("");
      setText("");
    }
    setMessage(goal ? "Ziele gespeichert" : "Mahlzeit gespeichert");
    setRevision((v) => v + 1);
  }
  function fields(m: Macros | null, goal = false) {
    return (
      <form
        key={JSON.stringify(m)}
        onSubmit={(e) => {
          e.preventDefault();
          void save(e.currentTarget, goal);
        }}
      >
        <div className={styles.grid}>
          {(["kcal", "protein"] as const).map((k) => (
            <label key={k}>
              {k === "kcal" ? "Kalorien (kcal)" : "Protein (g)"}
              <input
                name={k}
                type="number"
                inputMode="numeric"
                min={goal || k === "kcal" ? 1 : 0}
                max={k === "kcal" ? 9999 : 999}
                required
                defaultValue={m?.kcal ? m[k] : ""}
              />
            </label>
          ))}
        </div>
        <button className="btn btn-primary" disabled={busy || !ready}>
          {goal ? "Ziele speichern" : "Mahlzeit speichern"}
        </button>
      </form>
    );
  }
  return (
    <div className={styles.food}>
      <a href="/">‹ Heute</a>
      <h1>Essen & Training</h1>
      {ready ? (
        <section className="card">
          <small>HEUTE · {entries.length} Einträge</small>
          <div className={styles.grid}>
            <strong>
              {total.kcal}
              {goals && " / " + goals.kcal} kcal
            </strong>
            <strong>
              {total.protein}
              {goals && " / " + goals.protein} g Protein
            </strong>
          </div>
          <details>
            <summary>Tagesziele einstellen</summary>
            <p>
              Wähle gut versorgende, individuell abgestimmte Ziele. Es gibt
              keine automatische Kürzung.
            </p>
            {fields(goals, true)}
          </details>
        </section>
      ) : (
        <button className="btn" onClick={() => setRevision((v) => v + 1)}>
          Tagesdaten neu laden
        </button>
      )}
      <section className="card">
        <h2>Mahlzeit</h2>
        <label>
          Tippen oder per Tastatur diktieren
          <input
            autoComplete="off"
            placeholder="200 g Skyr und 30 g Haferflocken"
            value={text}
            onChange={(e) => {
              const value = e.target.value;
              setText(value);
              const suggestion = estimate(value);
              setDraft(suggestion);
              setMessage(suggestion ? "Grobe Schätzung · bitte prüfen" : "");
            }}
          />
        </label>
        {!draft && (
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={() => propose(null)}
          >
            Werte selbst eintragen
          </button>
        )}
        <details>
          <summary>Foto aufnehmen</summary>
          <p>
            Nur Essen fotografieren. Die App speichert das Bild nicht. Erst auf
            Knopfdruck geht es zur Schätzung an Anthropic.
          </p>
          <input
            aria-label="Essensfoto"
            type="file"
            accept="image/*"
            capture="environment"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              setPhoto("");
              if (file) {
                setBusy(true);
                try {
                  setPhoto(await resize(file));
                } catch {
                  setMessage("Foto nicht lesbar.");
                } finally {
                  setBusy(false);
                }
              }
            }}
          />
          {photo && (
            <>
              <img src={photo} alt="Lokale Vorschau" width="160" />
              <button className="btn" disabled={busy} onClick={analyse}>
                Dieses Foto einmal an Anthropic senden
              </button>
              <button className="btn" onClick={() => setPhoto("")}>
                Verwerfen
              </button>
            </>
          )}
        </details>
        <div role="status">{message}</div>
        {draft && fields(draft)}
      </section>
      <section className="card">
        <h2>Training & Erholung</h2>
        <p>{(ready && activity) || "Keine Tageswerte verfügbar"}</p>
        <a href="/training">Zum Training ›</a>
      </section>
      <section className="card">
        <h2>Wochencheck</h2>
        <p>
          Gewichtsmittel · 7 Tage{" "}
          {ready && recent !== null ? recent.toFixed(1) + " kg" : "–"} · 14 Tage{" "}
          {ready && fortnight !== null ? fortnight.toFixed(1) + " kg" : "–"}
        </p>
        <p>
          {ready && delta !== null
            ? "Zur Vorwoche " +
              (delta > 0 ? "+" : "") +
              delta.toFixed(2) +
              " kg"
            : "Für den Vergleich fehlen Messungen (mindestens drei pro Woche)."}
        </p>
        {[
          "Viel Hunger",
          "Wenig Erholung",
          "Kraft sinkt",
          "Zyklus oder PMS berücksichtigen",
        ].map((f) => (
          <label key={f}>
            <input
              type="checkbox"
              checked={flags.includes(f)}
              onChange={() =>
                setFlags(
                  flags.includes(f)
                    ? flags.filter((v) => v !== f)
                    : [...flags, f],
                )
              }
            />{" "}
            {f}
          </label>
        ))}
        <p>
          {flags.some((f) => !f.startsWith("Zyklus"))
            ? "Etwas mehr essen, Training erleichtern und Erholung prüfen."
            : flags.length
              ? "Schwankungen im persönlichen Verlauf betrachten. Ziele beibehalten."
              : !ready || delta === null
                ? "Erst weiter beobachten."
                : delta < 0
                  ? "Keine weitere Kürzung. Bei raschem Verlust Versorgung prüfen."
                  : "Portionen und Einträge prüfen. Erst nach mehreren Wochen neu entscheiden."}
        </p>
      </section>
      <Access />
    </div>
  );
}
