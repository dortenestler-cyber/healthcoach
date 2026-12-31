// Deno-Einstieg für die Fotoschätzung (lokale Edge Runtime). Nicht unter supabase/functions, damit ein Merge sie
// nicht automatisch hochlädt. Geheimnisse nur aus der Umgebung; fehlen sie, antwortet sie nie.
import { mealPhoto, supabaseAuth } from "../meal-photo.mjs";
import { cleanJPEG } from "../jpeg.mjs";
const env = (k: string) => Deno.env.get(k) ?? "";
const handler = mealPhoto({
  origin: env("PILOT_ORIGIN"),
  key: env("ANTHROPIC_API_KEY"),
  model: env("PILOT_MODEL"),
  upstream: env("PILOT_UPSTREAM") || undefined,
  authorizeAndCharge: supabaseAuth({ apiUrl: env("SUPABASE_URL"), anonKey: env("SUPABASE_ANON_KEY") }),
  cleanJPEG: async (b64: string) => cleanJPEG(b64),
});
Deno.serve(handler);
