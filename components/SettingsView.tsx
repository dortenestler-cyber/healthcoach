"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { clearPin } from "@/lib/pin";
import { disableFaceId } from "@/lib/faceid";
import { currentProfile, PROFILES, useCoachPrefs, useFeatures } from "@/lib/prefs";
import PageHead from "@/components/PageHead";
import { disablePush, currentSubscription, loadReminder } from "@/lib/push";
import { loadSettings } from "@/lib/training";
import { loadHabits } from "@/lib/habits";
import { MAX_AKTIONEN, useSchnellaktionen } from "@/lib/schnellaktionen";
import { ladeModus, MODI } from "@/lib/planVorschlag";
import { fmtAmount, DEFAULT_WATER_GOAL } from "@/lib/drinks";
import { runChecks, type Item } from "@/lib/garminCheck";
import Icon from "@/components/ui/Icon";

type Werte = { birth?: number; meds?: number; habits?: number; water?: number; modus?: string; push?: number | null };

// Einstellungen: Inhaltsverzeichnis. Eine Zeile je Thema mit dem aktuellen Wert, alles Weitere liegt auf Unterseiten.
export default function SettingsView() {
  const [email, setEmail] = useState("");
  const [w, setW] = useState<Werte>({});
  const [checks, setChecks] = useState<Item[] | null>(null);
  const features = useFeatures();
  const profile = currentProfile(features);
  const coach = useCoachPrefs();
  const [aktionen] = useSchnellaktionen();

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    loadSettings(sb).then((s) => setW((v) => ({ ...v, birth: typeof s.birthYear === "number" ? s.birthYear : undefined, water: typeof s.waterGoal === "number" ? s.waterGoal : DEFAULT_WATER_GOAL })));
    sb.from("medications").select("id, active").then(({ data }) => setW((v) => ({ ...v, meds: (data ?? []).filter((m: { active: boolean }) => m.active).length })));
    loadHabits(sb).then((h) => setW((v) => ({ ...v, habits: h.filter((x) => x.on).length }))).catch(() => undefined);
    ladeModus(sb).then((m) => setW((v) => ({ ...v, modus: MODI.find((x) => x.key === m)?.label }))).catch(() => undefined);
    currentSubscription()
      .then(async (sub) => {
        const r = sub ? await loadReminder(sub) : null;
        const n = !sub ? null : [r?.checkin_reminder, r?.evening_push, r?.training_push, r?.drink_push, r?.sauna_push].filter((x) => x ?? true).length;
        setW((v) => ({ ...v, push: n }));
      })
      .catch(() => setW((v) => ({ ...v, push: null })));
    runChecks().then(setChecks).catch(() => setChecks([]));
  }, []);

  const signOut = async () => {
    clearPin();
    disableFaceId();
    await disablePush().catch(() => undefined);
    await supabase()?.auth.signOut();
  };

  const warn = (checks ?? []).filter((i) => i.state === "warn");
  const coachWert = !coach.on ? "Aus" : w.modus ?? "An";

  return (
    <>
      <PageHead title="Einstellungen" gear={false} />

      {warn.length > 0 && (
        <section className="settings-group settings-attn" aria-label="Braucht Aufmerksamkeit">
          <div className="card settings-card">
            {warn.map((i) => (
              <Row key={i.label} label={`${i.label}: ${i.status}`} value="Prüfen" href="/einstellungen/garmin" />
            ))}
          </div>
        </section>
      )}

      <Group title="Du">
        <Row label="Profil" value={w.birth ? String(w.birth) : undefined} href="/einstellungen/profil" />
        <Row label="Medikamente & Supplements" value={w.meds === undefined ? undefined : `${w.meds} aktiv`} href="/einstellungen/medikamente" />
      </Group>

      <Group title="App">
        <Row label="Funktionen" value={profile ? PROFILES.find((p) => p.key === profile)?.label : "Eigene Auswahl"} href="/einstellungen/funktionen" />
        <Row label="Gewohnheiten" value={w.habits === undefined ? undefined : String(w.habits)} href="/einstellungen/gewohnheiten" />
        <Row label="Schnellaktionen" value={`${aktionen.length} von ${MAX_AKTIONEN}`} href="/einstellungen/schnellaktionen" />
        <Row label="Wasser & Getränke" value={w.water === undefined ? undefined : `${fmtAmount(w.water)} L`} href="/einstellungen/wasser" />
      </Group>

      <Group title="Coach & Mitteilungen">
        <Row label="Coach" value={coachWert} href="/einstellungen/coach" />
        <Row label="Mitteilungen" value={w.push === undefined ? undefined : w.push === null ? "Aus" : `${w.push} aktiv`} href="/einstellungen/mitteilungen" />
      </Group>

      <Group title="Garmin & Daten">
        <Row label="Garmin" value={checks === null ? "…" : warn.length ? "Prüfen" : "Ok"} href="/einstellungen/garmin" />
        <Row label="Kalender" href="/einstellungen/kalender" />
        <Row label="Export & Backup" href="/einstellungen/daten" />
        <Row label="Begriffe" href="/begriffe" />
      </Group>

      <section className="settings-group" aria-label="Konto">
        <div className="card settings-card">
          <Row label="Abmelden" value={email || undefined} onClick={signOut} />
        </div>
      </section>
    </>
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
