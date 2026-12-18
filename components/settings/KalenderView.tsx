"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import { supabase } from "@/lib/supabase";
import { shortDate } from "@/lib/dates";

type Token = { id: string; label: string; created_at: string; last_used_at: string | null };
const LABEL = "Kalender (iPhone)";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const newToken = () => "hck_" + Array.from(crypto.getRandomValues(new Uint8Array(24))).map((b) => b.toString(16).padStart(2, "0")).join("");

const feedUrl = (t: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/kalender?key=${t}`;

// Geplante Einheiten als abonnierbarer Kalender: eigener Schlüssel, nur der Hash wird gespeichert
export default function KalenderView() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data, error: e } = await sb.from("watch_tokens").select("id, label, created_at, last_used_at").like("label", "Kalender%").order("created_at", { ascending: false });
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
    const { error: e } = await sb.from("watch_tokens").insert({ token_hash: await sha256(t), label: LABEL });
    if (e) return setError("Schlüssel konnte nicht angelegt werden: " + e.message);
    setFresh(t);
    setCopied(false);
    setError("");
    load();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const remove = async (id: string) => {
    await supabase()?.from("watch_tokens").delete().eq("id", id);
    setFresh(null);
    load();
  };

  return (
    <>
      <Link href="/einstellungen" className="back-link">‹ Einstellungen</Link>
      <PageHead title="Kalender" gear={false} />
      {error && <p className="alert">{error}</p>}
      {fresh && (
        <section className="card">
          <h2>Deine Kalender-Adresse</h2>
          <code className="token">{feedUrl(fresh)}</code>
          <button type="button" className="btn btn-dark" onClick={() => copy(feedUrl(fresh))}>{copied ? "Kopiert" : "Adresse kopieren"}</button>
          <a className="btn btn-link" href={feedUrl(fresh).replace(/^https:/, "webcal:")}>Im Kalender abonnieren</a>
        </section>
      )}
      <section className="card">
        <h2>Training und Periode im Kalender</h2>
        {!tokens.length && <p>Noch keine Adresse.</p>}
        {tokens.map((t) => (
          <div key={t.id} className="card-row list-line">
            <div className="stack">
              <span className="row-strong">{t.label}</span>
              <span className="meta">
                angelegt {shortDate(new Date(t.created_at))} · {t.last_used_at ? "zuletzt abgerufen " + shortDate(new Date(t.last_used_at)) : "noch nicht abgerufen"}
              </span>
            </div>
            <button type="button" className="btn btn-link" onClick={() => remove(t.id)}>Trennen</button>
          </div>
        ))}
        <button type="button" className="btn btn-dashed" onClick={create}>+ Neue Kalender-Adresse erzeugen</button>
      </section>
    </>
  );
}
