import { sportOfGarmin } from "@/lib/training";

export type Plan = { sport: string; status: string };
export type GarminEintrag = { name: string | null; type_key: string | null; duration_s: number | null };

const eintrag = (a: GarminEintrag) =>
  (a.name || a.type_key || "Aktivität") + (a.duration_s ? " " + Math.round(a.duration_s / 60) + " min" : "");

/** Geplant, absolviert, ausgelassen getrennt. Eine erledigte Planung und eine Garmin-Aktivität derselben Sportart zählen einmal (Garmin gewinnt). */
export function aktivitaet(plans: Plan[], garmin: GarminEintrag[]) {
  const von = (status: string) => plans.filter((p) => p.status === status).map((p) => p.sport);
  const offen = [...garmin];
  const nurPlan: string[] = [];
  for (const sport of von("erledigt")) {
    const i = offen.findIndex((g) => sportOfGarmin(g.type_key) === sport);
    if (i >= 0) continue; // Garmin-Eintrag steht schon da
    nurPlan.push(sport);
  }
  return {
    geplant: von("geplant"),
    absolviert: [...garmin.map(eintrag), ...nurPlan],
    ausgelassen: von("ausgelassen"),
  };
}
