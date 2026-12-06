"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { shortDate } from "@/lib/dates";

type Token = { id: string; label: string; created_at: string; last_used_at: string | null };
export const KURZBEFEHL_LABEL = "Kurzbefehl (Apple Health)";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Nur Kleinbuchstaben und Ziffern, übersteht automatische Großschreibung
function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return "hck_" + Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const URL_IMPORT = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/health-import`;

// Apple Health per Kurzbefehl: eigener Schlüssel, nur der Hash wird gespeichert
export default function AppleHealthView() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [test, setTest] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data, error: e } = await sb.from("watch_tokens").select("id, label, created_at, last_used_at").like("label", "Kurzbefehl%").order("created_at", { ascending: false });
    if (e) setError("Schlüssel konnten nicht geladen werden: " + e.message);
    setTokens((data ?? []) as Token[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    const sb = supabase();
    if (!sb) return;
    const t = newToken();
    const { error: e } = await sb.from("watch_tokens").insert({ token_hash: await sha256(t), label: KURZBEFEHL_LABEL });
    if (e) return setError("Schlüssel konnte nicht angelegt werden: " + e.message);
    setFresh(t);
    setCopied("");
    setError("");
    load();
  };

  const runTest = async (token: string) => {
    setTest("Teste …");
    try {
      const res = await fetch(URL_IMPORT, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: "{}" });
      const body = await res.json().catch(() => ({}));
      setTest(res.ok ? "Verbindung klappt." : `Fehler ${res.status}: ${body?.error ?? "ohne Grund"}`);
    } catch (e) {
      setTest("Test nicht möglich: " + (e instanceof Error ? e.message : String(e)));
    }
  };

  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      setCopied("");
    }
  };

  const remove = async (id: string) => {
    await supabase()?.from("watch_tokens").delete().eq("id", id);
    load();
  };

  return (
    <>
      {error && <p className="alert">{error}</p>}
      {fresh && (
        <section className="card">
          <h2>Dein neuer Kurzbefehl-Schlüssel</h2>
          <code className="token">{fresh}</code>
          <button type="button" className="btn btn-dark" onClick={() => copy("key", fresh)}>{copied === "key" ? "Kopiert" : "Schlüssel kopieren"}</button>
          <code className="token">{URL_IMPORT}</code>
          <button type="button" className="btn btn-dark" onClick={() => copy("url", URL_IMPORT)}>{copied === "url" ? "Kopiert" : "Adresse kopieren"}</button>
          <button type="button" className="btn btn-link" onClick={() => runTest(fresh)}>Verbindung testen</button>
          {test && <p className={test.startsWith("Verbindung klappt") ? "note-ok" : "alert"}>{test}</p>}
        </section>
      )}
      <section className="card">
        <h2>Schlüssel für den Kurzbefehl</h2>
        {!tokens.length && <p>Noch kein Schlüssel.</p>}
        {tokens.map((t) => (
          <div key={t.id} className="card-row list-line">
            <div className="stack">
              <span className="row-strong">{t.label}</span>
              <span className="meta">
                angelegt {shortDate(new Date(t.created_at))} · {t.last_used_at ? "zuletzt aktiv " + shortDate(new Date(t.last_used_at)) : "noch nicht benutzt"}
              </span>
            </div>
            <button type="button" className="btn btn-link" onClick={() => remove(t.id)}>Trennen</button>
          </div>
        ))}
        <button type="button" className="btn btn-dashed" onClick={create}>+ Neuen Kurzbefehl-Schlüssel erzeugen</button>
      </section>
    </>
  );
}
