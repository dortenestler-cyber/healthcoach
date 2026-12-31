"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
function hex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
export default function Access() {
  const [scopes, setScopes] = useState<string[]>([]);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function change(permissions: string[]) {
    const sb = supabase();
    if (!sb) return;
    setBusy(true);
    setToken("");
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
      if (permissions.length) setToken("hc1_" + raw);
      else setScopes([]);
      setStatus(
        permissions.length
          ? "24 Stunden gültig. Alten Zugang ersetzt."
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
        if (!e.currentTarget.open) setToken("");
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
      {token && (
        <>
          <code>{token}</code>
          <button className="btn" onClick={() => setToken("")}>
            Ausblenden
          </button>
        </>
      )}
    </details>
  );
}
