// Kleine Attrappe für die Supabase-Datenbank (PostgREST) mit Speicher, für Funktionstests.
// Kann: select (eq, neq, gt, gte, lt, lte, in, is, order, limit), insert, update, delete, Einzelzeile, Zählung.
type Zeile = Record<string, unknown>;
export type Antwort = { status: number; headers: Record<string, string>; body: string };
export type Tabellen = Record<string, Zeile[]>;

export class Db {
  tabellen: Tabellen;
  private nextId = 1000;
  log: { methode: string; tabelle: string; body?: unknown }[] = [];
  /** Vorgabewerte wie in der echten Datenbank (Spalten-Defaults) */
  standard: Record<string, Zeile> = { planned_sessions: { status: "geplant" } };
  constructor(start: Tabellen = {}) {
    this.tabellen = JSON.parse(JSON.stringify(start));
  }
  rows(t: string) {
    return (this.tabellen[t] ??= []);
  }

  private passt(z: Zeile, params: URLSearchParams) {
    for (const [k, v] of params) {
      if (["select", "order", "limit", "offset", "columns", "on_conflict"].includes(k)) continue;
      const m = /^(eq|neq|gt|gte|lt|lte|in|is)\.(.*)$/.exec(v);
      if (!m) continue;
      const [, op, wert] = m;
      const a = z[k];
      const as = String(a);
      if (op === "eq" && as !== wert) return false;
      if (op === "neq" && as === wert) return false;
      if (op === "gt" && !(as > wert)) return false;
      if (op === "gte" && !(as >= wert)) return false;
      if (op === "lt" && !(as < wert)) return false;
      if (op === "lte" && !(as <= wert)) return false;
      if (op === "in" && !wert.replace(/^\(|\)$/g, "").split(",").map((x) => x.replace(/^"|"$/g, "")).includes(as)) return false;
      if (op === "is" && (wert === "null") !== (a == null)) return false;
    }
    return true;
  }

  /** Antwort für eine PostgREST-Anfrage. */
  antwort(methode: string, tabelle: string, params: URLSearchParams, headers: Record<string, string>, body: unknown): Antwort {
    const einzeln = (headers["accept"] ?? "").includes("vnd.pgrst.object");
    const zurueck = (headers["prefer"] ?? "").includes("return=representation");
    const alle = this.rows(tabelle);
    this.log.push({ methode, tabelle, body });
    const json = (status: number, daten: unknown, extra: Record<string, string> = {}): Antwort => ({ status, headers: { "content-type": "application/json", ...extra }, body: JSON.stringify(daten) });
    const fertig = (rows: Zeile[]): Antwort => {
      if (einzeln) return rows.length === 1 ? json(200, rows[0]) : json(406, { code: "PGRST116", message: "no rows", details: null, hint: null });
      return json(200, rows, { "content-range": rows.length ? `0-${rows.length - 1}/${rows.length}` : "*/0" });
    };

    if (methode === "GET" || methode === "HEAD") {
      let rows = alle.filter((z) => this.passt(z, params));
      const ord = params.get("order");
      if (ord) {
        const [feld, richtung] = ord.split(".");
        rows = [...rows].sort((x, y) => (String(x[feld]) < String(y[feld]) ? -1 : String(x[feld]) > String(y[feld]) ? 1 : 0) * (richtung === "desc" ? -1 : 1));
      }
      const lim = params.get("limit");
      if (lim) rows = rows.slice(0, Number(lim));
      if (methode === "HEAD") return { status: 200, headers: { "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}` }, body: "" };
      return fertig(rows);
    }
    if (methode === "POST" && (headers["prefer"] ?? "").includes("merge-duplicates")) {
      // Upsert: vorhandene Zeile (gleicher Schlüssel, bei Einstellungen die erste) ersetzen
      const schluessel = params.get("on_conflict");
      const neu = (body as Zeile);
      const felder = (schluessel ?? "").split(",").filter((k) => k in neu); // Konto-Spalte gibt es in der Attrappe nicht
      const alt = alle.find((z) => (felder.length ? felder.every((k) => z[k] === neu[k]) : tabelle === "settings"));
      if (alt) Object.assign(alt, neu);
      else alle.push({ id: this.nextId++, ...neu });
      return zurueck ? { ...fertig([alt ?? alle[alle.length - 1]]), status: 201 } : { status: 201, headers: {}, body: "" };
    }
    if (methode === "POST") {
      const neu = (Array.isArray(body) ? body : [body]).map((r) => ({ id: this.nextId++, ...(this.standard[tabelle] ?? {}), ...(r as Zeile) }));
      alle.push(...neu);
      return zurueck ? { ...fertig(neu), status: 201 } : { status: 201, headers: {}, body: "" };
    }
    if (methode === "PATCH") {
      const trifft = alle.filter((z) => this.passt(z, params));
      trifft.forEach((z) => Object.assign(z, body as Zeile));
      return zurueck ? fertig(trifft) : { status: 204, headers: {}, body: "" };
    }
    if (methode === "DELETE") {
      const trifft = alle.filter((z) => this.passt(z, params));
      this.tabellen[tabelle] = alle.filter((z) => !trifft.includes(z));
      return zurueck ? fertig(trifft) : { status: 204, headers: {}, body: "" };
    }
    return json(405, { message: "nicht unterstützt" });
  }
}
