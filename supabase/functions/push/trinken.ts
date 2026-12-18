// Getränke: Stand des Tages gegen das Ziel (wie lib/drinks.ts in der App, ohne Hitze-Zuschlag, den kennt nur die App).
// deno-lint-ignore-file no-explicit-any
type Any = any;

const CUP_L = 0.2;
const FACTORS = { kaffee: 0.8, tee: 0.9, alkohol: 0 };

export type TrinkStand = { fluid: number; goal: number; wasser: number };

export async function trinkStand(sb: Any, uid: string, day: string): Promise<TrinkStand | null> {
  const [log, set, plan, acts] = await Promise.all([
    sb.from("drink_log").select("kind, amount").eq("user_id", uid).eq("day", day),
    sb.from("settings").select("data").eq("user_id", uid).maybeSingle(),
    sb.from("planned_sessions").select("sport", { count: "exact", head: true }).eq("user_id", uid).eq("day", day).neq("status", "ausgelassen"),
    sb.from("garmin_activities").select("activity_id", { count: "exact", head: true }).eq("user_id", uid).gte("start_local", day + "T00:00:00").lt("start_local", day + "T23:59:59"),
  ]);
  if (log.error) return null;
  const s = ((set.data as Any)?.data ?? {}) as Record<string, any>;
  const f = (s.drinkFactors ?? {}) as Record<string, unknown>;
  const pick = (k: keyof typeof FACTORS) => (typeof f[k] === "number" && (f[k] as number) >= 0 && (f[k] as number) <= 1 ? (f[k] as number) : FACTORS[k]);
  const sum = (k: string) => ((log.data ?? []) as Any[]).filter((r) => r.kind === k).reduce((a, r) => a + Number(r.amount), 0);
  const wasser = sum("wasser");
  const fluid = wasser + CUP_L * (sum("kaffee") * pick("kaffee") + sum("tee") * pick("tee") + sum("alkohol") * pick("alkohol"));
  const num = (v: unknown, d: number) => (typeof v === "number" && v > 0 && v <= 10 ? v : d);
  const training = (plan.count ?? 0) > 0 || (acts.count ?? 0) > 0;
  const goal = training ? num(s.waterGoalTraining, 2.5) : num(s.waterGoal, 2);
  return { fluid: Math.round(fluid * 100) / 100, goal, wasser: Math.round(wasser * 100) / 100 };
}

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

// Text der Mitteilung, wenn weniger als die Hälfte erreicht ist; sonst null
export function mittagsText(t: TrinkStand): string | null {
  if (t.fluid >= t.goal / 2) return null;
  const wasser = t.wasser === 0 ? " Noch kein Wasser." : "";
  return `Erst ${fmt(t.fluid)} von ${fmt(t.goal)} L.${wasser} Ein Glas jetzt?`;
}
