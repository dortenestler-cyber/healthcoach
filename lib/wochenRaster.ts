// Erholungsraster für die Planwoche (Baukasten am Computer): je Muskel und Tag „Last“, „müde“ oder frei.
// Reine Schätzung aus geplanten und erfassten Einheiten (Faustwerte wie lib/muskeln.ts), keine Messung, keine Zyklusdaten.
import { stufe } from "@/lib/muskeln";
import { WEEKDAY_LABELS, fromIso } from "@/lib/training";

export type Zelle = "frei" | "last" | "muede" | "konflikt";
export type Konflikt = { tag: string; muskel: string; erholtAb: string };
export type Raster = { muskeln: string[]; zellen: Record<string, Zelle[]>; konflikte: Konflikt[] };

const wochentag = (d: Date) => WEEKDAY_LABELS[(d.getDay() + 6) % 7];

// tage: aufeinanderfolgende Tage (ISO), davon werden die letzten `anzeige` ausgegeben; die davor zählen nur für die Erholung.
// last: Tag → Muskel → wirksame Sätze der Einheit an diesem Tag.
export function wochenRaster(tage: string[], last: Record<string, Record<string, number>>, anzeige = 7, reihe: string[] = []): Raster {
  const muskeln = Array.from(new Set(tage.flatMap((t) => Object.keys(last[t] ?? {}).filter((m) => (last[t][m] ?? 0) >= 1))));
  const pos = (k: string) => (reihe.indexOf(k) < 0 ? 99 : reihe.indexOf(k));
  muskeln.sort((a, b) => pos(a) - pos(b));
  const zellen: Record<string, Zelle[]> = {};
  const konflikte: Konflikt[] = [];
  const ab = tage.length - anzeige;
  for (const m of muskeln) {
    let bis = 0; // Zeitpunkt, bis zu dem der Muskel noch müde ist
    const reihe_: Zelle[] = [];
    tage.forEach((iso, i) => {
      const mittag = fromIso(iso).getTime();
      const eff = last[iso]?.[m] ?? 0;
      const muede = bis > mittag;
      let z: Zelle = muede ? "muede" : "frei";
      if (eff >= 1) {
        z = muede ? "konflikt" : "last";
        if (muede && i >= ab) {
          let j = i + 1;
          while (j < tage.length && fromIso(tage[j]).getTime() < bis) j++;
          const d = j < tage.length ? fromIso(tage[j]) : new Date(bis);
          konflikte.push({ tag: iso, muskel: m, erholtAb: wochentag(d) });
        }
        const ende = fromIso(iso);
        ende.setHours(18, 0, 0, 0);
        bis = Math.max(bis, ende.getTime() + (24 + stufe(eff) * 48) * 3600_000);
      }
      if (i >= ab) reihe_.push(z);
    });
    zellen[m] = reihe_;
  }
  return { muskeln, zellen, konflikte };
}
