"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ReactNode } from "react";
import PageHead from "@/components/PageHead";
import { Group, Row, Toggle } from "@/components/SettingsView";
import { currentSubscription, disablePush, enablePush, loadReminder, pushSupport, setReminder, testPush, type PushSupport, type Reminder } from "@/lib/push";

const TIMES = ["06:30", "07:00", "07:30", "08:00", "08:30", "09:00"];
const EVENING = ["19:30", "20:00", "20:30", "21:00", "21:30", "22:00", "22:30"];

// Mitteilungen auf diesem Gerät, nach Thema gruppiert
export default function MitteilungenView() {
  const [support, setSupport] = useState<PushSupport | null>(null);
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [time, setTime] = useState("07:30");
  const [rem, setRem] = useState<Reminder | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setSupport(pushSupport());
    currentSubscription().then(async (s) => {
      setSub(s);
      const r = s ? await loadReminder(s) : null;
      if (r) {
        setTime(r.remind_at);
        setRem(r);
      }
    });
  }, []);

  const run = async (job: () => Promise<string | void>) => {
    setBusy(true);
    setMsg("");
    try {
      const m = await job();
      if (m) setMsg(m);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
    const s = await currentSubscription();
    setSub(s);
    setRem(s ? await loadReminder(s) : null);
    setBusy(false);
  };
  const flip = (k: "checkin_reminder" | "training_push" | "show_values" | "evening_push" | "drink_push" | "drink_mid_push" | "sauna_push" | "pause_push" | "warn_push" | "periode_push") => {
    if (!sub) return;
    const next = !(rem?.[k] ?? true);
    run(() => setReminder(sub, { [k]: next }));
  };

  const wrap = (children: ReactNode) => (
    <>
      <Link href="/einstellungen" className="back-link">‹ Einstellungen</Link>
      <PageHead title="Mitteilungen" gear={false} />
      {children}
    </>
  );
  if (support === "homescreen") {
    return wrap(<Group title="Mitteilungen"><Row label="Nur möglich, wenn Health Coach auf dem Home-Bildschirm liegt: in Safari Teilen › Zum Home-Bildschirm." /></Group>);
  }
  if (support === "none") return wrap(<Group title="Mitteilungen"><Row label="Auf diesem Gerät nicht verfügbar." /></Group>);

  const timeSelect = (id: string, value: string, options: string[], onPick: (t: string) => void) => (
    <select id={id} className="input settings-select" aria-label="Uhrzeit" value={value} disabled={busy} onChange={(e) => onPick(e.target.value)}>
      {(options.includes(value) ? options : [...options, value]).map((t) => (
        <option key={t} value={t}>
          {t} Uhr
        </option>
      ))}
    </select>
  );
  const eveningAt = rem?.evening_at ?? "21:00";
  const startOn = rem?.checkin_reminder ?? true;
  const eveningOn = rem?.evening_push ?? true;

  return wrap(
    <>
      <Group title="Mitteilungen">
        <Toggle
          label="Mitteilungen"
          note="Nur auf diesem Gerät"
          on={!!sub}
          disabled={busy || support === null}
          onChange={() => run(() => (sub ? disablePush() : enablePush(time)))}
        />
      </Group>
      {sub && (
        <>
          <Group title="Täglich">
            <Toggle label="Tagesstart" on={startOn} disabled={busy} onChange={() => flip("checkin_reminder")} />
            {startOn && (
              <div className="settings-row">
                <label htmlFor="remind-at" className="row-label">Uhrzeit</label>
                {timeSelect("remind-at", time, TIMES, (t) => { setTime(t); run(() => setReminder(sub, { remind_at: t })); })}
              </div>
            )}
            <Toggle label="Tagesabschluss" on={eveningOn} disabled={busy} onChange={() => flip("evening_push")} />
            {eveningOn && (
              <div className="settings-row">
                <label htmlFor="evening-at" className="row-label">Uhrzeit</label>
                {timeSelect("evening-at", eveningAt, EVENING, (t) => run(() => setReminder(sub, { evening_at: t })))}
              </div>
            )}
          </Group>
          <Group title="Training">
            <Toggle label="Nach dem Training" on={rem?.training_push ?? true} disabled={busy} onChange={() => flip("training_push")} />
            <Toggle label="Pausenende" on={rem?.pause_push ?? true} disabled={busy} onChange={() => flip("pause_push")} />
          </Group>
          <Group title="Erinnerungen">
            <Toggle label="Trinken nach 3 Stunden Pause" on={rem?.drink_push ?? true} disabled={busy} onChange={() => flip("drink_push")} />
            <Toggle label="Trinken mittags hinter dem Ziel" on={rem?.drink_mid_push ?? true} disabled={busy} onChange={() => flip("drink_mid_push")} />
            <Toggle label="Sauna" on={rem?.sauna_push ?? true} disabled={busy} onChange={() => flip("sauna_push")} />
          </Group>
          <Group title="Hinweise">
            <Toggle label="Warnungen (Garmin)" on={rem?.warn_push ?? true} disabled={busy} onChange={() => flip("warn_push")} />
            <Toggle label="Periode verschoben" on={rem?.periode_push ?? true} disabled={busy} onChange={() => flip("periode_push")} />
          </Group>
          <Group title="Anzeige">
            <Toggle label="Werte in Mitteilungen zeigen" on={rem?.show_values ?? true} disabled={busy} onChange={() => flip("show_values")} />
          </Group>
          <button type="button" className="btn btn-soft" disabled={busy} onClick={() => run(async () => { await testPush(); return "Gesendet. Sie sollte gleich erscheinen."; })}>
            Testmitteilung senden
          </button>
        </>
      )}
      {msg && <p className="settings-note" role="status">{msg}</p>}
    </>
  );
}
