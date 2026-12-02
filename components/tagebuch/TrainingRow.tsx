"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ErfassenZeile } from "@/components/ui/Erfassen";
import EditSheet from "@/components/ui/EditSheet";
import ChipWahl from "@/components/ui/ChipWahl";
import Icon from "@/components/ui/Icon";
import { GRUPPEN, KATALOG, STANDARD_FAVORITEN, sportByKey, type KatalogSport } from "@/lib/sportKatalog";
import { loadSettings, saveSettings, SPORTS, type Sport } from "@/lib/training";
import { useBlatt } from "@/lib/useBlatt";
import { announceNewData } from "@/lib/refresh";

// Training eines Tages im Tagebuch (Paket C): Zeile mit der Zusammenfassung, Blatt mit Favoriten, Dauer und Anstrengung.
// „Alle Sportarten“ öffnet den Katalog (rund 60, in Gruppen, eigener Name möglich). Ein Stern macht eine Sportart zum Favoriten.
// Erfasst wird als erledigte Einheit (planned_sessions). Sportarten außerhalb der fünf Bereiche laufen unter „Sonstiges“
// mit eigenem Namen (sport_label), der erst nach der Migration gespeichert wird.
const DAUER = ["15", "30", "45", "60", "90"];
const ANSTRENGUNG = Array.from({ length: 10 }, (_, i) => String(i + 1));
type Einheit = { id: string; sport: Sport; sport_label?: string | null; duration_min: number | null; status: string };

export default function TrainingRow({ day }: { day: string }) {
  const [einheiten, setEinheiten] = useState<Einheit[]>([]);
  const [garmin, setGarmin] = useState(0);
  const [favs, setFavs] = useState<string[]>(STANDARD_FAVORITEN);
  const [open, setOpen] = useState(false);
  const [katalog, setKatalog] = useState(false);
  const [suche, setSuche] = useState("");
  const [eigen, setEigen] = useState("");
  const [wahl, setWahl] = useState<string[]>([]); // Schlüssel der gewählten Sportart oder „eigen:Name“
  const [dauer, setDauer] = useState<string[]>([]);
  const [rpe, setRpe] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useBlatt("training", () => setOpen(true));

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [p, g] = await Promise.all([
      sb.from("planned_sessions").select("*").eq("day", day).neq("status", "ausgelassen"),
      sb.from("garmin_activities").select("activity_id", { count: "exact", head: true }).gte("start_local", day + "T00:00:00").lt("start_local", day + "T23:59:59"),
    ]);
    setEinheiten(((p.data ?? []) as Einheit[]).filter((e) => e.status === "erledigt"));
    setGarmin(g.count ?? 0);
  }, [day]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    loadSettings(sb).then((s) => { if (Array.isArray(s.favSports)) setFavs(s.favSports); });
  }, []);

  const sternen = async (key: string) => {
    const sb = supabase();
    if (!sb) return;
    const neu = favs.includes(key) ? favs.filter((k) => k !== key) : [...favs, key];
    setFavs(neu);
    const s = await loadSettings(sb); // frisch laden, damit nichts Anderes überschrieben wird
    const { error: e } = await saveSettings(sb, { ...s, favSports: neu });
    if (e) setError("Favoriten konnten nicht gespeichert werden: " + e.message);
  };

  const gewaehlteSportart = (): { core: Sport; label: string | null } | null => {
    const k = wahl[0];
    if (!k) return null;
    if (k.startsWith("eigen:")) return { core: "sonstiges", label: k.slice(6) };
    const s = sportByKey(k);
    if (!s) return null;
    return { core: s.core, label: s.label === SPORTS[s.core].label ? null : s.label };
  };
  const speichern = async () => {
    const sb = supabase();
    const sp = gewaehlteSportart();
    if (!sb || !sp) return;
    setSaving(true);
    const min = dauer[0] ? Number(dauer[0]) : null;
    const felder: Record<string, unknown> = { day, sport: sp.core, time: null, source: "eigen", status: "erledigt", duration_min: min, rpe: rpe[0] ? Number(rpe[0]) : null };
    let { error: e } = await sb.from("planned_sessions").insert(sp.label ? { ...felder, sport_label: sp.label } : felder);
    if (e && /sport_label/.test(e.message)) ({ error: e } = await sb.from("planned_sessions").insert(felder)); // Spalte noch nicht da: ohne eigenen Namen
    setSaving(false);
    if (e) return setError("Das hat nicht geklappt: " + e.message);
    setError("");
    setOpen(false);
    setWahl([]); setDauer([]); setRpe([]);
    load();
    announceNewData();
  };

  const favListe = useMemo(() => favs.map((k) => sportByKey(k)).filter((x): x is KatalogSport => !!x), [favs]);
  const gefiltert = KATALOG.filter((k) => !suche.trim() || k.label.toLowerCase().includes(suche.trim().toLowerCase()));
  if (!supabase()) return null;

  const name = (e: Einheit) => e.sport_label || SPORTS[e.sport].label;
  const text = [...einheiten.map((e) => name(e) + (e.duration_min ? ` · ${e.duration_min} Min` : "")), garmin ? `${garmin} ${garmin === 1 ? "Einheit" : "Einheiten"} aus Garmin` : ""].filter(Boolean).join(", ") || "Kein Training eingetragen";
  const optionen = [...favListe.map((k) => ({ key: k.key, label: k.label })), ...(wahl[0]?.startsWith("eigen:") ? [{ key: wahl[0], label: wahl[0].slice(6) }] : []), ...(wahl[0] && !wahl[0].startsWith("eigen:") && !favs.includes(wahl[0]) && sportByKey(wahl[0]) ? [{ key: wahl[0], label: sportByKey(wahl[0])!.label }] : [])];

  return (
    <>
      <ErfassenZeile icon="kettlebell" ton="training" titel="Training" text={text} rechts={einheiten.length || garmin ? "erledigt" : "leer"} onClick={() => setOpen(true)} />
      <EditSheet
        title={katalog ? "Alle Sportarten" : "Training eintragen"}
        open={open}
        onClose={() => { setOpen(false); setKatalog(false); }}
        onSave={katalog ? () => setKatalog(false) : speichern}
        saveLabel={katalog ? "Fertig" : "Eintragen"}
        canSave={katalog || wahl.length > 0}
        saving={saving}
        error={error}
      >
        {katalog ? (
          <>
            <input className="input" type="search" placeholder="Sportart suchen" aria-label="Sportart suchen" value={suche} onChange={(e) => setSuche(e.target.value)} />
            {GRUPPEN.map((g) => {
              const liste = gefiltert.filter((k) => k.gruppe === g);
              if (!liste.length) return null;
              return (
                <div key={g}>
                  <p className="blatt-label">{g}</p>
                  {liste.map((k) => (
                    <div key={k.key} className="stern-zeile">
                      <button type="button" className="stern-name" onClick={() => { setWahl([k.key]); setKatalog(false); }}>{k.label}</button>
                      <button type="button" className="stern" aria-pressed={favs.includes(k.key)} aria-label={`${k.label} ${favs.includes(k.key) ? "aus den Favoriten nehmen" : "als Favorit"}`} onClick={() => sternen(k.key)}>
                        <Icon name="stern" size={22} />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
            <p className="blatt-label">Eigene Sportart</p>
            <div className="stern-zeile">
              <input className="input" placeholder="Name" aria-label="Eigene Sportart" maxLength={40} value={eigen} onChange={(e) => setEigen(e.target.value)} />
              <button type="button" className="btn btn-soft btn-44" disabled={!eigen.trim()} onClick={() => { setWahl(["eigen:" + eigen.trim()]); setEigen(""); setKatalog(false); }}>Wählen</button>
            </div>
          </>
        ) : (
          <>
            <p className="blatt-label">Favoriten</p>
            <ChipWahl label="Sportart" optionen={optionen} gewaehlt={wahl} onChange={setWahl} />
            <button type="button" className="btn btn-link blatt-mehr" onClick={() => setKatalog(true)}>Alle Sportarten <Icon name="weiter" size={14} /></button>
            <p className="blatt-label">Dauer in Minuten</p>
            <ChipWahl label="Dauer in Minuten" optionen={DAUER.map((k) => ({ key: k, label: k }))} gewaehlt={dauer} onChange={setDauer} />
            <p className="blatt-label">Anstrengung · 1 sehr leicht, 10 maximal</p>
            <ChipWahl label="Anstrengung" optionen={ANSTRENGUNG.map((k) => ({ key: k, label: k }))} gewaehlt={rpe} onChange={setRpe} />
          </>
        )}
      </EditSheet>
    </>
  );
}
