"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { daysAgo, isoDay, shiftDay } from "@/lib/dates";
import { aktivitaet } from "@/lib/essenAktivitaet";
import { pilotEnabled } from "@/lib/pilot";
import {
  clearEntwurf,
  loadEntwurf,
  saveEntwurf,
  type Basis,
} from "@/lib/essenEntwurf";
import styles from "./page.module.css";
import Access from "./Access";

type Macros = { kcal: number; protein: number };
type Source = "tabelle" | "foto" | "manuell";
type Entry = Macros & {
  id: string;
  source: Source | null;
  portion: string | null;
};
const sourceLabel: Record<Source, string> = {
  tabelle: "Schätzung aus Gramm-Tabelle",
  foto: "Fotoschätzung (KI)",
  manuell: "selbst eingetragen",
};
const MAX_FILE = 12_000_000;
const MAX_PIXELS = 40_000_000;
const TYPES = [
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
  "image/webp",
];
/** Zielwerte: harte Grenzen (Fehler) und weiche Hinweise (Warnung). */
function checkGoal(m: Macros, previous: Macros | null) {
  if (!Number.isInteger(m.kcal) || !Number.isInteger(m.protein))
    return { error: "Bitte ganze Zahlen eintragen.", warning: "" };
  if (m.kcal < 1200)
    return {
      error:
        "Unter 1200 kcal am Tag nur mit ärztlicher Begleitung. Bitte einen höheren Wert wählen.",
      warning: "",
    };
  if (m.kcal > 6000 || m.protein < 40 || m.protein > 300)
    return {
      error:
        "Werte außerhalb des üblichen Bereichs (Protein 40–300 g, Kalorien 1200–6000).",
      warning: "",
    };
  const warnings = [];
  if (previous && m.kcal < previous.kcal * 0.8)
    warnings.push(
      "Das senkt dein Ziel um über 20 %. Besser in kleineren Schritten anpassen.",
    );
  if (m.protein * 4 > m.kcal * 0.4)
    warnings.push("Protein liegt über 40 % der Kalorien.");
  return { error: "", warning: warnings.join(" ") };
}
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
  if (file.size > MAX_FILE || (file.type && !TYPES.includes(file.type)))
    throw Error();
  const image = await createImageBitmap(file);
  if (image.width * image.height > MAX_PIXELS) {
    image.close();
    throw Error();
  }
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
  const [source, setSource] = useState<Source>("manuell");
  const [pendingDelete, setPendingDelete] = useState("");
  const [flags, setFlags] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  const [photoOk, setPhotoOk] = useState(false);
  const [base, setBase] = useState<Basis | null>(null);
  const sb = supabase();
  const pilot = pilotEnabled();
  useEffect(() => {
    if (!sb) return;
    const { data } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" || event === "USER_UPDATED") {
        clearEntwurf();
        setDraft(null);
        setId("");
        setText("");
        setBase(null);
        setPhoto("");
        setEntries([]);
        setGoals(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);
  useEffect(() => {
    if (!sb || !pilot) return;
    void sb
      .rpc("pilot_status")
      .then(({ data }) => setPhotoOk(data?.photo === true));
  }, [sb, pilot]);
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
      sb
        .from("food_log")
        .select("id,kcal,protein,source,portion")
        .eq("day", day)
        .order("id"),
      sb.from("food_goals").select("kcal,protein").limit(1),
      sb
        .from("body_measurements")
        .select("day,weight_kg")
        .gte("day", isoDay(daysAgo(13))),
      sb.from("planned_sessions").select("sport,status").eq("day", day),
      sb
        .from("garmin_activities")
        .select("name,type_key,duration_s")
        .gte("start_local", day + "T00:00:00")
        .lt("start_local", shiftDay(day, 1) + "T00:00:00"),
      sb.from("garmin_daily").select("sleep_seconds,bb_max").eq("day", day),
    ]).then(async ([e, g, w, t, ga, s]) => {
      const owner = (await sb.auth.getSession()).data.session?.user.id ?? "";
      if (!active) return;
      if (e.error || g.error) {
        setMessage("Tagesdaten fehlen. Verbindung und Testdatenbank prüfen.");
        return;
      }
      setEntries(e.data);
      const open = owner ? loadEntwurf(owner, day) : null;
      if (open) {
        const same = e.data.find((x: Entry) => x.id === open.id);
        const applied =
          same &&
          same.kcal === open.kcal &&
          same.protein === open.protein &&
          (same.portion ?? null) === open.portion &&
          same.source === open.source;
        if (applied)
          clearEntwurf(); // Server hat genau diese Fassung: gespeichert
        else {
          setId(open.id);
          setSource(open.source);
          setText(open.portion ?? "");
          setBase(same ? open.base : null);
          setDraft({ kcal: open.kcal, protein: open.protein });
          setMessage(
            "Unbestätigte Mahlzeit wiederhergestellt. Bitte erneut speichern.",
          );
        }
      }
      setGoals(g.data[0] ?? null);
      setWeights(w.data ?? []);
      const sleep = s.data?.[0];
      const act = aktivitaet(t.data ?? [], ga.data ?? []);
      if (w.error || t.error || ga.error || s.error)
        setMessage(
          "Gewicht, Training oder Erholung konnten nicht geladen werden.",
        );
      setActivity(
        [
          act.geplant.length && "Geplant: " + act.geplant.join(", "),
          act.absolviert.length && "Absolviert: " + act.absolviert.join(", "),
          act.ausgelassen.length &&
            "Ausgelassen: " + act.ausgelassen.join(", "),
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
    if (!m) setSource("manuell");
    setMessage(
      m
        ? "Grobe Schätzung · bitte prüfen"
        : "Welche Menge? Gramm und Lebensmittel angeben oder Werte selbst eintragen.",
    );
  }
  async function analyse() {
    if (!sb || !photo || !photoOk) return;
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
      setSource("foto");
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
    if (goal) {
      const check = checkGoal(m, goals);
      if (check.error) {
        setMessage(check.error);
        return;
      }
      if (check.warning) setMessage(check.warning);
    }
    const uid = id || crypto.randomUUID();
    if (!goal) setId(uid);
    const edited =
      draft && (draft.kcal !== m.kcal || draft.protein !== m.protein);
    const portion =
      String(values.get("portion") ?? "")
        .trim()
        .slice(0, 60) || null;
    const owner = (await sb.auth.getSession()).data.session?.user.id;
    if (!owner) {
      setMessage("Nicht angemeldet.");
      return;
    }
    const src = edited ? "manuell" : source;
    if (!goal)
      saveEntwurf({ owner, day, id: uid, ...m, portion, source: src, base });
    setBusy(true);
    let error: unknown = null;
    if (goal)
      ({ error } = await sb
        .from("food_goals")
        .upsert(m, { onConflict: "user_id" }));
    else if (base) {
      // Bearbeiten: nur auf dem Stand, den ich gesehen habe. Sonst Konflikt, außer die Fassung steht schon dort.
      const payload = { ...m, source: src, portion };
      const res = await sb
        .from("food_log")
        .update(payload)
        .eq("id", uid)
        .eq("kcal", base.kcal)
        .eq("protein", base.protein)
        .select("id");
      error = res.error;
      if (!error && !res.data?.length) {
        const now = await sb
          .from("food_log")
          .select("kcal,protein,portion,source")
          .eq("id", uid);
        const cur = now.data?.[0];
        const applied =
          cur &&
          cur.kcal === m.kcal &&
          cur.protein === m.protein &&
          (cur.portion ?? null) === portion &&
          cur.source === src;
        if (now.error) error = now.error;
        else if (!applied) {
          setBusy(false);
          setMessage(
            "Die Mahlzeit wurde inzwischen geändert. Bitte neu laden und erneut bearbeiten.",
          );
          return;
        }
      }
    } else
      ({ error } = await sb
        .from("food_log")
        .upsert(
          { ...m, day, id: uid, source: src, portion },
          { onConflict: "user_id,id" },
        ));
    setBusy(false);
    if (error) {
      setMessage("Speichern unbestätigt. Bitte erneut versuchen.");
      return;
    }
    if (!goal) {
      clearEntwurf();
      setId("");
      setBase(null);
      setDraft(null);
      setPhoto("");
      setText("");
    }
    setMessage(
      goal
        ? "Ziele gespeichert" +
            (checkGoal(m, goals).warning
              ? ". " + checkGoal(m, goals).warning
              : "")
        : "Mahlzeit gespeichert",
    );
    setRevision((v) => v + 1);
  }
  async function remove(entry: string) {
    if (!sb || busy || !ready) return;
    if (pendingDelete !== entry) {
      setPendingDelete(entry);
      return;
    }
    setBusy(true);
    const { error } = await sb.from("food_log").delete().eq("id", entry);
    setBusy(false);
    setPendingDelete("");
    setMessage(
      error
        ? "Löschen unbestätigt. Bitte erneut versuchen."
        : "Mahlzeit gelöscht",
    );
    if (!error) setRevision((v) => v + 1);
  }
  function edit(e: Entry) {
    setId(e.id);
    setBase({ kcal: e.kcal, protein: e.protein });
    setSource(e.source ?? "manuell");
    setText(e.portion ?? "");
    setDraft({ kcal: e.kcal, protein: e.protein });
    setMessage("Mahlzeit wird bearbeitet");
  }
  function fields(m: Macros | null, goal = false) {
    return (
      <form
        noValidate={goal}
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
                min={goal ? (k === "kcal" ? 1200 : 40) : k === "kcal" ? 1 : 0}
                max={
                  goal ? (k === "kcal" ? 6000 : 300) : k === "kcal" ? 9999 : 999
                }
                required
                defaultValue={m?.kcal ? m[k] : ""}
              />
            </label>
          ))}
        </div>
        {!goal && (
          <label>
            Bezeichnung (optional)
            <input
              name="portion"
              maxLength={60}
              defaultValue={text}
              autoComplete="off"
            />
          </label>
        )}
        {!goal && <small>Quelle: {sourceLabel[source]}</small>}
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
          {entries.length > 0 && (
            <ul className={styles.list}>
              {entries.map((e) => (
                <li key={e.id}>
                  {e.portion || "Mahlzeit"} · {e.kcal} kcal · {e.protein} g ·{" "}
                  {e.source ? sourceLabel[e.source] : "unbekannte Quelle"}{" "}
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => edit(e)}
                  >
                    Bearbeiten
                  </button>{" "}
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => void remove(e.id)}
                  >
                    {pendingDelete === e.id ? "Wirklich löschen" : "Löschen"}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <details>
            <summary>Tagesziele einstellen</summary>
            <p>
              Wähle gut versorgende Ziele, mindestens 1200 kcal und 40 g
              Protein. Es gibt keine automatische Kürzung.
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
              if (suggestion) setSource("tabelle");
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
        {pilot && (
          <details>
            <summary>Foto aufnehmen</summary>
            <label>
              <input
                type="checkbox"
                checked={photoOk}
                disabled={busy}
                onChange={async (e) => {
                  const allow = e.target.checked;
                  if (!sb) return;
                  setBusy(true);
                  const { error } = await sb.rpc("pilot_photo_optin", {
                    allow,
                  });
                  setBusy(false);
                  if (!error) {
                    setPhotoOk(allow);
                    if (!allow) setPhoto(""); // Zustimmung zurückgenommen: Bild und Vorschau weg
                  } else
                    setMessage(
                      "Zustimmung unbestätigt. Bitte erneut versuchen.",
                    );
                }}
              />{" "}
              Foto-Analyse erlauben (getrennt vom Zugang für Carlo)
            </label>
            <p>
              Nur Essen fotografieren. Die App speichert das Bild nicht. Erst
              auf Knopfdruck geht es zur Schätzung an Anthropic.
            </p>
            <input
              aria-label="Essensfoto"
              type="file"
              accept="image/*"
              capture="environment"
              disabled={busy || !photoOk}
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
        )}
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
      {pilot && <Access />}
    </div>
  );
}
