"use client";

import ChipWahl from "@/components/ui/ChipWahl";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { clearPin, LOCK_AFTER_MS } from "@/lib/pin";
import { disableFaceId, enableFaceId, faceIdAvailable, faceIdOn } from "@/lib/faceid";
import {
  COACH_LIMITS,
  currentProfile,
  PROFILES,
  setCoachPrefs,
  useCoachPrefs,
  useFeatures,
} from "@/lib/prefs";
import { startOfToday } from "@/lib/dates";
import PageHead from "@/components/PageHead";
import PushRows from "@/components/settings/PushRows";
import WaterGoalRows from "@/components/settings/WaterGoalRows";
import { disablePush } from "@/lib/push";
import { loadSettings, saveSettings } from "@/lib/training";
import Icon from "@/components/ui/Icon";
import { ladeModus, MODI, speichereModus, type VorschlagModus } from "@/lib/planVorschlag";

// Einstellungen: nur, was du einmal einrichtest. Gruppen: Konto & Sicherheit, Funktionen & Gewohnheiten,
// Geräte, Coach & Mitteilungen, Daten, Hilfe. Auswertungen (Verlauf, Muster) stehen in ihren Bereichen.
export default function SettingsView() {
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase()?.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  const changePin = () => {
    clearPin();
    window.location.href = "/";
  };

  const signOut = async () => {
    clearPin();
    disableFaceId();
    await disablePush().catch(() => undefined);
    await supabase()?.auth.signOut();
  };

  const features = useFeatures();
  const profile = currentProfile(features);

  return (
    <>
      <PageHead title="Einstellungen" sub={email ? `Angemeldet als ${email}` : "Health Coach"} gear={false} />

      <Group title="Konto & Sicherheit">
        <FaceIdRow />
        <Row label="PIN ändern" note="Du legst danach eine neue PIN fest." onClick={changePin} />
        <Row label="Automatische Sperre" value={`nach ${Math.round(LOCK_AFTER_MS / 60000)} Min. im Hintergrund`} />
        <Row label="Abmelden" note="PIN und Face ID auf diesem Gerät werden dabei gelöscht." onClick={signOut} />
      </Group>

      <Group title="Über dich">
        <BirthYearRow />
      </Group>

      <Group title="Funktionen & Gewohnheiten">
        <Row
          label="Funktionen"
          note="Bereiche ein- und ausblenden"
          value={profile ? PROFILES.find((p) => p.key === profile)?.label : "Eigene Auswahl"}
          href="/einstellungen/funktionen"
        />
        <Row label="Gewohnheiten" note="Sauna, Alkohol, eigene · ein- und ausblenden" href="/einstellungen/gewohnheiten" />
        <Row label="Schnellaktionen" note="Was das ＋ unten anbietet" href="/einstellungen/schnellaktionen" />
        <WaterGoalRows />
      </Group>

      <Group title="Geräte">
        <Row label="Uhr verbinden" note="Schlüssel für die Fenix anlegen oder löschen." href="/uhr" />
        <Row label="Einrichtungs-Check" note="Garmin, Coach und letzter Abruf" href="/einstellungen/check" />
      </Group>

      <CoachGroup />

      <Group title="Daten">
        <Row label="Export & Backup" note="Sicherung als JSON, Tabellen als CSV, Wiederherstellen" href="/einstellungen/daten" />
        <Row label="Nutzung" note="Welche Bereiche du wie oft öffnest" href="/einstellungen/nutzung" />
      </Group>

      <Group title="Hilfe">
        <Row label="Begriffe" note="HRV, Body Battery, Ruhepuls und mehr, kurz erklärt" href="/begriffe" />
        <p className="settings-note">
          Health Coach stellt keine Diagnosen und schlägt keine Dosierungen vor. Bei Warnzeichen bitte ärztlich abklären lassen.
        </p>
      </Group>
    </>
  );
}

function BirthYearRow() {
  const [year, setYear] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    loadSettings(sb).then((s) => {
      if (typeof s.birthYear === "number") setYear(s.birthYear);
      setLoaded(true);
    });
  }, []);

  const save = async (v: number) => {
    setYear(v);
    const sb = supabase();
    if (!sb) return;
    const s = await loadSettings(sb);
    const { error: e } = await saveSettings(sb, { ...s, birthYear: v });
    setError(e ? "Speichern hat nicht geklappt: " + e.message : "");
  };

  const shown = year ?? new Date().getFullYear() - 40;
  return (
    <>
      <div className="settings-row">
        <span className="row-label">Geburtsjahr</span>
        <div className="stepper">
          <button type="button" aria-label="Früher" disabled={!loaded} onClick={() => save(shown - 1)}>−</button>
          <span>{year ?? "–"}</span>
          <button type="button" aria-label="Später" disabled={!loaded} onClick={() => save(shown + 1)}>+</button>
        </div>
      </div>
      {error && <p className="settings-note" role="alert">{error}</p>}
    </>
  );
}

function FaceIdRow() {
  const [avail, setAvail] = useState<boolean | null>(null);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setOn(faceIdOn());
    faceIdAvailable().then(setAvail);
  }, []);

  const toggle = async () => {
    setMsg("");
    if (on) {
      disableFaceId();
      setOn(false);
      return;
    }
    const err = await enableFaceId();
    if (err) setMsg(err);
    else setOn(true);
  };

  if (avail === false) {
    return <Row label="Face ID" note="Auf diesem Gerät nicht verfügbar. Die PIN schützt die App." />;
  }
  return (
    <>
      <Toggle label="Face ID" note="Entsperren mit Face ID, die PIN bleibt als Rückfall." on={on} disabled={avail === null} onChange={toggle} />
      {msg && <p className="settings-note" role="status">{msg}</p>}
    </>
  );
}

function CoachGroup() {
  const prefs = useCoachPrefs();
  const [today, setToday] = useState<number | null>(null);
  const [month, setMonth] = useState<{ cost: number; answers: number } | null>(null);
  const [costNote, setCostNote] = useState("");
  const [modus, setModus] = useState<VorschlagModus>("warn");

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    ladeModus(sb).then(setModus).catch(() => {});
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    sb.from("coach_messages")
      .select("id", { count: "exact", head: true })
      .eq("role", "user")
      .gte("created_at", startOfToday().toISOString())
      .then(({ count }) => setToday(count ?? 0));
    sb.from("coach_messages")
      .select("cost_usd")
      .eq("role", "assistant")
      .gte("created_at", monthStart.toISOString())
      .then(({ data, error }) => {
        if (error) {
          setCostNote("Kosten werden erst nach der Datenbank-Ergänzung „coach_kosten“ erfasst.");
          return;
        }
        const rows = (data ?? []) as { cost_usd: number | null }[];
        setMonth({ cost: rows.reduce((s, r) => s + Number(r.cost_usd ?? 0), 0), answers: rows.length });
        if (rows.some((r) => r.cost_usd === null)) setCostNote("Ältere Antworten ohne Kostenangabe zählen nicht mit.");
      });
  }, []);

  const usd = (v: number) => v.toLocaleString("de-DE", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <Group title="Coach & Mitteilungen">
      <Toggle label="Coach" note={prefs.on ? "Fragen gehen an Claude." : "Aus: keine Fragen, keine Kosten."} on={prefs.on} onChange={() => setCoachPrefs({ on: !prefs.on })} />
      {prefs.on && (
        <div className="settings-row">
          <span className="stack">
            <span className="row-label">Fragen pro Tag</span>
            <span className="meta">{today === null ? "…" : `Heute ${today} von ${prefs.dailyLimit}`}</span>
          </span>
          <ChipWahl label="Fragen pro Tag" optionen={COACH_LIMITS.map((n) => ({ key: String(n), label: String(n) }))} gewaehlt={[String(prefs.dailyLimit)]} onChange={(g) => g[0] && setCoachPrefs({ dailyLimit: Number(g[0]) })} />
        </div>
      )}
      {prefs.on && (
        <div className="settings-row">
          <span className="stack">
            <span className="row-label">Vorschläge zum Trainingsplan</span>
          </span>
          <ChipWahl label="Vorschläge zum Trainingsplan" optionen={MODI} gewaehlt={[modus]} onChange={(g) => { const m = g[0] as VorschlagModus | undefined; const sb = supabase(); if (m && sb) { setModus(m); void speichereModus(sb, m); } }} />
        </div>
      )}
      <Row
        label="Kosten diesen Monat"
        note={costNote || (month ? `${month.answers} ${month.answers === 1 ? "Antwort" : "Antworten"}, Preise laut Anthropic` : undefined)}
        value={month ? usd(month.cost) : "…"}
      />
      <PushRows />
    </Group>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="settings-group" aria-label={title}>
      <h2 className="settings-title">{title}</h2>
      <div className="card settings-card">{children}</div>
    </section>
  );
}

export function Toggle({ label, note, on, disabled, onChange }: { label: string; note?: string; on: boolean; disabled?: boolean; onChange: () => void }) {
  return (
    <button type="button" className="settings-row" role="switch" aria-checked={on} disabled={disabled} onClick={onChange}>
      <span className="stack">
        <span className="row-label">{label}</span>
        {note && <span className="meta">{note}</span>}
      </span>
      <span className="switch" data-on={on} aria-hidden="true">
        <span className="switch-knob" />
      </span>
      <span className="sr-only">{on ? "an" : "aus"}</span>
    </button>
  );
}

export function Row({ label, value, note, href, onClick }: { label: string; value?: string; note?: string; href?: string; onClick?: () => void }) {
  const body = (
    <>
      <span className="stack">
        <span className="row-label">{label}</span>
        {note && <span className="meta">{note}</span>}
      </span>
      {value && <span className="meta settings-value">{value}</span>}
      {(href || onClick) && <span className="settings-chevron" aria-hidden="true"><Icon name="weiter" size={18} /></span>}
    </>
  );
  if (href) {
    return (
      <Link href={href} className="settings-row">
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" className="settings-row" onClick={onClick}>
        {body}
      </button>
    );
  }
  return <div className="settings-row">{body}</div>;
}
