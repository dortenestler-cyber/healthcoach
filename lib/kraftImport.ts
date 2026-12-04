// Plan aus Screenshots (z. B. Bevel) einlesen: Bilder verkleinern, an den Coach schicken, Antwort prüfen.
// Es gehen nur die Bilder und die feste Anweisung an die Claude-API. Gespeichert wird erst nach dem Prüfen.
import { supabase } from "@/lib/supabase";

export type ImportUebung = { name: string; saetze: number; wdh: number; kg: number; paar: boolean; pause_s: number | null; unsicher: boolean };
export type ImportTag = { name: string; uebungen: ImportUebung[] };
export type ImportPlan = { name: string; tage: ImportTag[] };

// Bild auf höchstens 1400 px und JPEG verkleinern (kleiner, schneller, günstiger)
export async function bildVorbereiten(file: File): Promise<{ media_type: string; data: string }> {
  const bmp = await createImageBitmap(file);
  const f = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * f);
  c.height = Math.round(bmp.height * f);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.8);
  return { media_type: "image/jpeg", data: url.slice(url.indexOf(",") + 1) };
}

const zahl = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v.replace(",", ".")) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

// Antwort des Coachs prüfen: nur bekannte Felder, Zahlen in vernünftigen Grenzen, Fehlendes wird „unsicher“
export function pruefeImport(text: string): ImportPlan {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("Im Bild wurde kein Plan erkannt.");
  let raw: unknown;
  try { raw = JSON.parse(m[0]); } catch { throw new Error("Die Antwort war nicht lesbar. Bitte noch einmal versuchen."); }
  const o = raw as { name?: unknown; tage?: unknown };
  const tage: ImportTag[] = (Array.isArray(o.tage) ? o.tage : []).slice(0, 14).map((t, i) => {
    const tt = t as { name?: unknown; uebungen?: unknown };
    const uebungen: ImportUebung[] = (Array.isArray(tt.uebungen) ? tt.uebungen : []).slice(0, 30).flatMap((u) => {
      const x = u as Record<string, unknown>;
      const name = typeof x.name === "string" ? x.name.trim().slice(0, 60) : "";
      if (!name) return [];
      const saetze = zahl(x.saetze, 1, 12);
      const wdh = zahl(x.wdh, 1, 100);
      const kg = zahl(x.kg, 0, 200);
      return [{
        name,
        saetze: saetze ?? 3,
        wdh: wdh ?? 10,
        kg: kg ?? 0,
        paar: x.paar === true,
        pause_s: zahl(x.pause_s, 10, 600),
        unsicher: x.unsicher === true || saetze === null || wdh === null || kg === null,
      }];
    });
    return { name: typeof tt.name === "string" && tt.name.trim() ? tt.name.trim().slice(0, 60) : `Tag ${i + 1}`, uebungen };
  }).filter((t) => t.uebungen.length);
  if (!tage.length) throw new Error("Im Bild wurde kein Plan erkannt.");
  return { name: typeof o.name === "string" && o.name.trim() ? o.name.trim().slice(0, 60) : "Importierter Plan", tage };
}

export async function planAusBildern(files: File[]): Promise<ImportPlan> {
  const sb = supabase();
  if (!sb) throw new Error("Nicht verbunden.");
  const images = await Promise.all(files.slice(0, 4).map(bildVorbereiten));
  const { data, error } = await sb.functions.invoke("coach", { body: { mode: "plan_bild", message: "Lies den Trainingsplan aus den Bildern.", images } });
  let detail = (data as { error?: string } | null)?.error;
  if (error) {
    detail = (error as Error).message;
    try {
      const res = (error as { context?: Response }).context;
      if (res && typeof res.json === "function") detail = (await res.json())?.error ?? detail;
    } catch { /* Standardtext */ }
  }
  const antwort = (data as { answer?: string } | null)?.answer;
  if (detail || !antwort) throw new Error(detail ?? "Keine Antwort erhalten.");
  return pruefeImport(antwort);
}

// Vorlage-Eintrag in workout_templates.items
export type VorlagenEintrag = { exercise: string; sets: number; reps: number; kg: number; pair: boolean; rest_s: number | null };
export const alsVorlage = (t: ImportTag): VorlagenEintrag[] => t.uebungen.map((u) => ({ exercise: u.name, sets: u.saetze, reps: u.wdh, kg: u.kg, pair: u.paar, rest_s: u.pause_s }));
