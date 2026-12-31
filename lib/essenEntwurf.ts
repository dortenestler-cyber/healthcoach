// Unbestätigte Mahlzeit (Entwurf) für den Fall, dass die Antwort beim Speichern verloren ging.
// Nur im Tab (sessionStorage), nur für das Konto, das ihn angelegt hat, höchstens 15 Minuten, nur nötige Felder.
// Beim Abmelden und bei Kontowechsel wird er gelöscht, fremde Entwürfe werden nie angezeigt.
const KEY = "essen-offen";
const MAX_AGE_MS = 15 * 60 * 1000;
export type Basis = { kcal: number; protein: number };
export type Entwurf = {
  owner: string;
  day: string;
  id: string;
  kcal: number;
  protein: number;
  portion: string | null;
  source: "tabelle" | "foto" | "manuell";
  base: Basis | null; // bei Bearbeitung: Stand, auf dem die Änderung beruht
  at: number;
};
export function clearEntwurf(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nichts zu tun
  }
}
export function saveEntwurf(d: Omit<Entwurf, "at">): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...d, at: Date.now() }));
  } catch {
    // Speicher gesperrt: dann gibt es keine Wiederaufnahme
  }
}
export function loadEntwurf(owner: string, day: string): Entwurf | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    const ok =
      d &&
      d.owner === owner &&
      d.day === day &&
      typeof d.id === "string" &&
      Number.isInteger(d.kcal) &&
      Number.isInteger(d.protein) &&
      ["tabelle", "foto", "manuell"].includes(d.source) &&
      Date.now() - d.at < MAX_AGE_MS;
    if (!ok) {
      clearEntwurf(); // fremd, abgelaufen oder beschädigt: nie anzeigen
      return null;
    }
    return d as Entwurf;
  } catch {
    clearEntwurf();
    return null;
  }
}
