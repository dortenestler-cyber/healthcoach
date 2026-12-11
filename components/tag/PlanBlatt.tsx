"use client";

// Training planen: ein Blatt zum Anlegen und Bearbeiten einer geplanten Einheit (Tagesblatt im Kalender).
// Sportart aus dem Katalog, Datum, Uhrzeit, Dauer, Kraft-Vorlage, Notiz. Speichert in planned_sessions, keine Migration.
// Verknüpfung Einheit ↔ Vorlage in settings.data.planVorlagen (wie die Wochenansicht im Plan-Baukasten).

import { useEffect, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import { supabase } from "@/lib/supabase";
import { KATALOG, GRUPPEN, sportByKey } from "@/lib/sportKatalog";
import { loadSettings, saveSettings, SPORTS, type Session } from "@/lib/training";
import { announceNewData } from "@/lib/refresh";

const HAUPT = ["kettlebell", "karate", "bouldern", "laufen"];
const ZEITEN = [["Morgens", "07:00"], ["Mittags", "12:00"], ["Abends", "18:00"]] as const;
const DAUERN = [30, 45, 60, 90];
type Vorlage = { id: string; name: string; items: { kind?: string }[] };

const keyOf = (s: Session) => (s.sport_label ? KATALOG.find((k) => k.label === s.sport_label)?.key : KATALOG.find((k) => k.core === s.sport)?.key) ?? "kettlebell";

// session: bearbeiten; sonst neu am Tag day
export default function PlanBlatt({ open, day, session, onClose, onSaved }: { open: boolean; day: string; session: Session | null; onClose: () => void; onSaved: () => void }) {
  const [sportKey, setSportKey] = useState("kettlebell");
  const [datum, setDatum] = useState(day);
  const [zeit, setZeit] = useState("");
  const [dauer, setDauer] = useState("");
  const [vorlage, setVorlage] = useState("");
  const [notiz, setNotiz] = useState("");
  const [vorlagen, setVorlagen] = useState<Vorlage[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setDatum(session?.day ?? day);
    setSportKey(session ? keyOf(session) : "kettlebell");
    setZeit(session?.time ?? "");
    setDauer(session?.duration_min ? String(session.duration_min) : "");
    setNotiz(session?.note ?? "");
    setVorlage("");
    const sb = supabase();
    if (!sb) return;
    (async () => {
      const [v, s] = await Promise.all([sb.from("workout_templates").select("id, name, items").order("created_at", { ascending: false }).limit(40), loadSettings(sb)]);
      setVorlagen(((v.data ?? []) as Vorlage[]).map((x) => ({ ...x, items: Array.isArray(x.items) ? x.items : [] })));
      if (session) setVorlage(((s.planVorlagen ?? {}) as Record<string, string>)[session.id] ?? "");
    })();
  }, [open, day, session]);

  const sport = sportByKey(sportKey) ?? KATALOG[0];
  const gewaehlt = vorlagen.find((v) => v.id === vorlage);
  const mitVorlage = sport.core === "kettlebell" || sport.core === "karate";
  const passend = vorlagen.filter((v) => (sport.core === "karate" ? v.items.some((x) => x.kind === "karate") : !v.items.every((x) => x.kind === "karate")));

  const save = async () => {
    const sb = supabase();
    if (!sb) return;
    setSaving(true);
    const min = Number(dauer);
    const row = {
      day: datum,
      sport: sport.core,
      time: zeit || null,
      duration_min: Number.isFinite(min) && min >= 1 && min <= 600 ? Math.round(min) : null,
      note: (mitVorlage && gewaehlt ? gewaehlt.name : notiz.trim() || null)?.slice(0, 200) ?? null,
      sport_label: sport.core === "sonstiges" ? sport.label.slice(0, 40) : null,
    };
    const schreibe = (r: Record<string, unknown>) => (session ? sb.from("planned_sessions").update(r).eq("id", session.id).select("id").single() : sb.from("planned_sessions").insert({ ...r, source: "eigen" }).select("id").single());
    let { data, error: e } = await schreibe(row);
    // Spalte sport_label fehlt noch (Migration nicht gelaufen): ohne eigenen Namen speichern
    if (e && /sport_label/.test(e.message)) {
      const { sport_label: _l, ...ohne } = row;
      ({ data, error: e } = await schreibe({ ...ohne, ...(sport.core === "sonstiges" ? { note: [sport.label, row.note].filter(Boolean).join(" · ").slice(0, 200) } : {}) }));
    }
    if (e) {
      setSaving(false);
      return setError(e.code === "23505" ? "Diese Sportart ist an diesem Tag schon geplant (Datenbank noch nicht aktualisiert)." : "Das hat nicht geklappt: " + e.message);
    }
    const id = (data as { id: string }).id;
    const s = await loadSettings(sb);
    const links = { ...((s.planVorlagen ?? {}) as Record<string, string>) };
    if (mitVorlage && gewaehlt) links[id] = gewaehlt.id;
    else delete links[id];
    await saveSettings(sb, { ...s, planVorlagen: links });
    setSaving(false);
    announceNewData();
    onSaved();
    onClose();
  };

  const loesche = async () => {
    const sb = supabase();
    if (!sb || !session) return;
    const { error: e } = await sb.from("planned_sessions").delete().eq("id", session.id);
    if (e) return setError("Das hat nicht geklappt: " + e.message);
    announceNewData();
    onSaved();
    onClose();
  };

  return (
    <EditSheet title={session ? "Training bearbeiten" : "Training planen"} open={open} onClose={onClose} onSave={save} onDelete={session ? loesche : undefined} deleteQuestion="Dieses geplante Training löschen?" saving={saving} saveLabel={session ? "Speichern" : "Planen"} error={error}>
      <div className="day-pick">
        <span className="label">Sportart</span>
        <div className="pills wrap">
          {HAUPT.map((k) => (
            <button key={k} type="button" className="pill pill-sm" aria-pressed={sportKey === k} onClick={() => setSportKey(k)}>
              {sportByKey(k)?.label}
            </button>
          ))}
        </div>
        <label className="field">
          <span className="meta">Weitere</span>
          <select className="input" value={HAUPT.includes(sportKey) ? "" : sportKey} onChange={(e) => e.target.value && setSportKey(e.target.value)} aria-label="Weitere Sportart">
            <option value="">–</option>
            {GRUPPEN.map((g) => (
              <optgroup key={g} label={g}>
                {KATALOG.filter((k) => k.gruppe === g && !HAUPT.includes(k.key)).map((k) => (
                  <option key={k.key} value={k.key}>{k.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="label">Datum</span>
        <input className="input" type="date" value={datum} onChange={(e) => e.target.value && setDatum(e.target.value)} />
      </label>
      <div className="day-pick">
        <span className="label">Uhrzeit</span>
        <div className="pills wrap">
          <button type="button" className="pill pill-sm" aria-pressed={zeit === ""} onClick={() => setZeit("")}>Offen</button>
          {ZEITEN.map(([n, z]) => (
            <button key={z} type="button" className="pill pill-sm" aria-pressed={zeit === z} onClick={() => setZeit(z)}>{n}</button>
          ))}
        </div>
        <label className="field">
          <span className="meta">Genau</span>
          <input className="input" type="time" value={zeit} onChange={(e) => setZeit(e.target.value)} aria-label="Uhrzeit" />
        </label>
      </div>
      <div className="day-pick">
        <span className="label">Dauer</span>
        <div className="pills wrap">
          <button type="button" className="pill pill-sm" aria-pressed={dauer === ""} onClick={() => setDauer("")}>Offen</button>
          {DAUERN.map((m) => (
            <button key={m} type="button" className="pill pill-sm" aria-pressed={dauer === String(m)} onClick={() => setDauer(String(m))}>{m} min</button>
          ))}
        </div>
        <label className="field">
          <span className="meta">Minuten</span>
          <input className="input" inputMode="numeric" value={dauer} onChange={(e) => setDauer(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))} aria-label="Dauer in Minuten" />
        </label>
      </div>
      {mitVorlage && passend.length > 0 && (
        <label className="field">
          <span className="label">Vorlage</span>
          <select className="input" value={vorlage} onChange={(e) => setVorlage(e.target.value)}>
            <option value="">Keine</option>
            {passend.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        </label>
      )}
      {!(mitVorlage && gewaehlt) && (
        <label className="field">
          <span className="label">Notiz</span>
          <input className="input" value={notiz} maxLength={200} onChange={(e) => setNotiz(e.target.value)} />
        </label>
      )}
      <span className="meta">{SPORTS[sport.core].label}{sport.core === "sonstiges" ? ` · ${sport.label}` : ""}</span>
    </EditSheet>
  );
}
