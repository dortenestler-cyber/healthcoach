import { sportOfGarmin } from "@/lib/training";

export type Plan = { sport: string; status: string };
export type GarminEintrag = {
  name: string | null;
  type_key: string | null;
  duration_s: number | null;
};

const eintrag = (a: GarminEintrag) =>
  (a.name || a.type_key || "Aktivität") +
  (a.duration_s ? " " + Math.round(a.duration_s / 60) + " min" : "");

/** Geplant, absolviert, ausgelassen getrennt. Je eine erledigte Planung und eine Garmin-Aktivität derselben Sportart zählen einmal (1:1, Garmin gewinnt), weitere Pläne bleiben sichtbar. */
export function aktivitaet(plans: Plan[], garmin: GarminEintrag[]) {
  const von = (status: string) =>
    plans.filter((p) => p.status === status).map((p) => p.sport);
  const benutzt = new Set<number>(); // jeder Garmin-Eintrag erledigt höchstens einen Plan (1:1)
  const nurPlan: string[] = [];
  for (const sport of von("erledigt")) {
    const i = garmin.findIndex(
      (g, k) => !benutzt.has(k) && sportOfGarmin(g.type_key) === sport,
    );
    if (i >= 0) benutzt.add(i);
    else nurPlan.push(sport);
  }
  return {
    geplant: von("geplant"),
    absolviert: [...garmin.map(eintrag), ...nurPlan],
    ausgelassen: von("ausgelassen"),
  };
}
