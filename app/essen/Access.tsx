"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
function hex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
export default function Access() {
  const [scopes, setScopes] = useState<string[]>([]);
  const secret = useRef(""); // Geheimnis nur im Arbeitsspeicher, nie im DOM, Speicher oder in der Adresse
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [hasSecret, setHasSecret] = useState(false);
  const [expires, setExpires] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  function forget() {
    secret.current = "";
    clearTimeout(timer.current);
    setHasSecret(false);
  }
  async function load() {
    const { data } = (await supabase()?.rpc("pilot_status")) ?? {};
    setScopes(Array.isArray(data?.scopes) ? data.scopes : []);
    setExpires(
      data?.expires ? new Date(data.expires).toLocaleString("de-DE") : "",
    );
  }
  useEffect(() => forget, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText("hc1_" + secret.current);
      setStatus(
        "Kopiert. Nur im sicheren Speicher des Testservers einfügen, danach Zwischenablage leeren.",
      );
    } catch {
      setStatus("Kopieren nicht möglich. Zugang widerrufen und neu erstellen.");
    }
    forget();
  }
  async function change(permissions: string[]) {
    const sb = supabase();
    if (!sb) return;
    setBusy(true);
    forget();
    try {
      const raw = hex(crypto.getRandomValues(new Uint8Array(32)));
      const verifier = hex(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)),
        ),
      );
      const { error } = await sb.rpc("pilot_access", {
        scopes: permissions,
        verifier: permissions.length ? verifier : null,
      });
      if (error) throw Error();
      if (permissions.length) {
        secret.current = raw;
        setHasSecret(true);
        timer.current = setTimeout(forget, 60000);
      } else setScopes([]);
      await load();
      setStatus(
        permissions.length
          ? "24 Stunden gültig. Alten Zugang ersetzt. Das Geheimnis wird einmal kopiert und nach 60 Sekunden verworfen."
          : "Zugang widerrufen.",
      );
    } catch {
      setStatus("Änderung unbestätigt. Bitte Widerruf erneut versuchen.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      className="card"
      onToggle={(e) => {
        if (!e.currentTarget.open) forget();
        else void load();
      }}
    >
      <summary>Carlo · Testzugang</summary>
      <p>
        Nur für den isolierten Testserver. Keine automatische Verbindung.
        Schlüssel nie im Chat teilen.
      </p>
      {Object.entries({
        food: "Ernährung",
        training: "Training",
        weight: "Gewicht",
      }).flatMap(([area, label]) =>
        ["read", "write"].map((mode) => {
          const key = area + "." + mode;
          return (
            <label key={key}>
              <input
                type="checkbox"
                checked={scopes.includes(key)}
                onChange={() =>
                  setScopes(
                    scopes.includes(key)
                      ? scopes.filter((s) => s !== key)
                      : [...scopes, key],
                  )
                }
              />{" "}
              {label} {mode === "read" ? "lesen" : "schreiben"}
            </label>
          );
        }),
      )}
      <button
        className="btn"
        disabled={!scopes.length || busy}
        onClick={() => change(scopes)}
      >
        Zugang erstellen oder ersetzen
      </button>
      <button className="btn" disabled={busy} onClick={() => change([])}>
        Zugang widerrufen
      </button>
      <p role="status">{status}</p>
      {expires && (
        <p>
          Aktiv bis {expires}: {scopes.join(", ")}
        </p>
      )}
      {hasSecret && (
        <button className="btn" onClick={() => void copy()}>
          Geheimnis einmal kopieren
        </button>
      )}
    </details>
  );
}
