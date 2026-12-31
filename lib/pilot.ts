// Staging-Schalter für den isolierten Coach-Pilot (Foto-Analyse, Zugang für Carlo).
// Aktiv nur, wenn NEXT_PUBLIC_PILOT_STAGING genau dem Host der Supabase-Adresse entspricht,
// z. B. 127.0.0.1 für den lokalen Stack. Ohne Wert (Standard, Produktion) bleibt alles aus.
export function pilotEnabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_PILOT_STAGING;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!flag || !url) return false;
  try {
    return new URL(url).hostname === flag;
  } catch {
    return false;
  }
}
