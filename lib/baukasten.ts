// Plan-Baukasten (Konzept: Projektordner plan-baukasten/konzept.md): Einheiten aus Blöcken und Einträgen zusammenstellen.
// Reine Rechnung, keine Oberfläche. Gespeichert wird in workout_templates.items (jsonb), neue Felder sind optional,
// ältere Vorlagen bleiben lesbar. Supersätze nutzen die Gruppenlogik aus lib/kraft.ts (benachbarte Einträge, Nummer `gruppe`).
import { gruppeBereinigen, verbinde, type MitGruppe } from "@/lib/kraft";
import { TECHNIKEN } from "@/lib/karate/grundschule";

export type BlockKey = "aufwaermen" | "kraft" | "karate" | "dehnen";
export const BLOCK_NAMEN: Record<BlockKey, string> = { aufwaermen: "Aufwärmen", kraft: "Kraft", karate: "Karate", dehnen: "Dehnen" };
export const BLOCK_REIHE: BlockKey[] = ["aufwaermen", "kraft", "karate", "dehnen"];

export type KarateArt = "technik" | "kata" | "partner";
export type KarateModus = "wdh" | "zeit" | "durchgang";

export type Eintrag = MitGruppe & {
  id: string;
  block: string; // Block-Kennung
  kind: "kraft" | "karate";
  name: string;
  geraet: string | null;
  muskeln: string[];
  sets: number;
  reps: number; // bei Karate: Wert (Wiederholungen, Sekunden oder Durchgänge)
  kg: number;
  rest_s: number;
  art?: KarateArt;
  modus?: KarateModus;
  ref?: string; // Katalogschlüssel (Technik)
};
export type Block = { id: string; key: BlockKey; name: string };
export type Entwurf = { name: string; bloecke: Block[]; items: Eintrag[] };

export const leer = (): Entwurf => ({ name: "Meine Einheit", bloecke: [], items: [] });
let zaehler = 0;
export const neueId = () => `b${Date.now().toString(36)}${(zaehler++).toString(36)}`;

// Reihenfolge: Einträge liegen immer nach Block geordnet (Reihenfolge der Blöcke), innerhalb des Blocks wie eingefügt
export function ordnen(e: Entwurf): Entwurf {
  const pos = new Map(e.bloecke.map((b, i) => [b.id, i]));
  const items = e.items.map((x, i) => ({ x, i })).sort((a, b) => (pos.get(a.x.block) ?? 99) - (pos.get(b.x.block) ?? 99) || a.i - b.i).map((o) => o.x);
  const nutz = new Set(items.map((x) => x.block));
  return { ...e, bloecke: e.bloecke.filter((b) => nutz.has(b.id)), items: gruppeBereinigen(items) };
}

export function blockFuer(e: Entwurf, key: BlockKey): [Entwurf, Block] {
  const da = e.bloecke.find((b) => b.key === key);
  if (da) return [e, da];
  const b: Block = { id: neueId(), key, name: BLOCK_NAMEN[key] };
  // an der Stelle einfügen, die zur festen Reihenfolge passt
  const rang = BLOCK_REIHE.indexOf(key);
  const bl = [...e.bloecke];
  const i = bl.findIndex((x) => BLOCK_REIHE.indexOf(x.key) > rang);
  bl.splice(i < 0 ? bl.length : i, 0, b);
  return [{ ...e, bloecke: bl }, b];
}

// Baustein der Bibliothek
export type Baustein = Omit<Eintrag, "id" | "block" | "gruppe">;
export const standardBlock = (b: Baustein): BlockKey => (b.kind === "karate" ? "karate" : "kraft");

export function einfuegen(e: Entwurf, b: Baustein, blockId?: string, index?: number): Entwurf {
  let ent = e;
  let ziel = e.bloecke.find((x) => x.id === blockId);
  if (!ziel) [ent, ziel] = blockFuer(e, standardBlock(b));
  const neu: Eintrag = { ...b, id: neueId(), block: ziel.id, gruppe: null };
  const items = [...ent.items];
  const imBlock = items.map((x, i) => (x.block === ziel!.id ? i : -1)).filter((i) => i >= 0);
  const at = index === undefined || index >= imBlock.length ? (imBlock.length ? imBlock[imBlock.length - 1] + 1 : items.length) : imBlock[index];
  items.splice(at, 0, neu);
  return ordnen({ ...ent, items });
}

export function verschiebeEintrag(e: Entwurf, id: string, blockId: string, index: number): Entwurf {
  const x = e.items.find((i) => i.id === id);
  if (!x) return e;
  const rest = e.items.filter((i) => i.id !== id);
  const imBlock = rest.map((i, k) => (i.block === blockId ? k : -1)).filter((k) => k >= 0);
  const at = index >= imBlock.length ? (imBlock.length ? imBlock[imBlock.length - 1] + 1 : rest.length) : imBlock[index];
  rest.splice(at, 0, { ...x, block: blockId, gruppe: null });
  return ordnen({ ...e, items: rest });
}

// Eintrag `id` auf Eintrag `zielId` ablegen: beide bilden einen Supersatz (nur Kraft, im selben Block)
export function supersatz(e: Entwurf, id: string, zielId: string): Entwurf {
  const x = e.items.find((i) => i.id === id);
  const z = e.items.find((i) => i.id === zielId);
  if (!x || !z || id === zielId || x.kind !== "kraft" || z.kind !== "kraft") return e;
  const rest = e.items.filter((i) => i.id !== id);
  const zi = rest.findIndex((i) => i.id === zielId);
  // hinter das Ende der Gruppe des Ziels setzen
  let ende = zi;
  while (z.gruppe !== null && rest[ende + 1]?.gruppe === z.gruppe) ende++;
  rest.splice(ende + 1, 0, { ...x, block: z.block, gruppe: null });
  return ordnen({ ...e, items: verbinde(rest, ende) });
}

export const loeseEintrag = (e: Entwurf, id: string): Entwurf => ordnen({ ...e, items: e.items.map((i) => (i.id === id ? { ...i, gruppe: null } : i)) });
export const entferne = (e: Entwurf, id: string): Entwurf => ordnen({ ...e, items: e.items.filter((i) => i.id !== id) });
export const dupliziere = (e: Entwurf, id: string): Entwurf => {
  const i = e.items.findIndex((x) => x.id === id);
  if (i < 0) return e;
  const items = [...e.items];
  items.splice(i + 1, 0, { ...items[i], id: neueId(), gruppe: null });
  return ordnen({ ...e, items });
};
export const aendere = (e: Entwurf, id: string, patch: Partial<Eintrag>): Entwurf => ({ ...e, items: e.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
export const verschiebeBlock = (e: Entwurf, id: string, nach: number): Entwurf => {
  const von = e.bloecke.findIndex((b) => b.id === id);
  if (von < 0 || nach < 0 || nach >= e.bloecke.length) return e;
  const bl = [...e.bloecke];
  const [b] = bl.splice(von, 1);
  bl.splice(nach, 0, b);
  return ordnen({ ...e, bloecke: bl });
};

// Schätzung der Dauer in Minuten: Kraft ca. 40 s je Satz plus Pause (im Supersatz nur die längere Pause je Runde), Karate nach Modus
export function minuten(items: Eintrag[]): number {
  let s = 0;
  for (let i = 0; i < items.length; i++) {
    const x = items[i];
    if (x.kind === "kraft") {
      const inGruppe = x.gruppe !== null && items[i - 1]?.gruppe === x.gruppe;
      s += x.sets * 40 + (inGruppe ? 0 : x.sets * x.rest_s);
    } else if (x.modus === "zeit") s += x.reps * Math.max(1, x.sets);
    else if (x.modus === "durchgang") s += x.reps * Math.max(1, x.sets) * 90;
    else s += x.reps * Math.max(1, x.sets) * 3 + 30;
  }
  return Math.round(s / 60);
}
export const blockMinuten = (items: Eintrag[], blockId: string) => minuten(items.filter((x) => x.block === blockId));

// Karate-Bausteine: Grundschule (Techniken), Kata und Partnerübungen aus dem Prüfungsprogramm
export function karateBausteine(kata: string[], partner: string[]): Baustein[] {
  const b = (name: string, art: KarateArt, modus: KarateModus, reps: number, sets: number, ref?: string): Baustein => ({ kind: "karate", name, geraet: null, muskeln: [], sets, reps, kg: 0, rest_s: 0, art, modus, ref });
  return [
    ...TECHNIKEN.map((t) => b(t.name, "technik", "wdh", 20, 3, t.key)),
    ...kata.map((k) => b(k, "kata", "durchgang", 3, 1)),
    ...partner.map((p) => b(p, "partner", "zeit", 300, 1)),
  ];
}

// Speichern: flache Liste in `items`, Felder der bisherigen Vorlagen bleiben (exercise, sets, reps, kg, pair, rest_s, group)
export function zuItems(e: Entwurf): Record<string, unknown>[] {
  const o = ordnen(e);
  return o.items.map((x) => ({
    exercise: x.name, sets: x.sets, reps: x.reps, kg: x.kg, pair: false, rest_s: x.rest_s, group: x.gruppe,
    kind: x.kind, block: o.bloecke.find((b) => b.id === x.block)?.key ?? "kraft", blockName: o.bloecke.find((b) => b.id === x.block)?.name,
    geraet: x.geraet, muskeln: x.muskeln, art: x.art, modus: x.modus, ref: x.ref,
  }));
}

type Roh = { exercise?: string; sets?: number; reps?: number; kg?: number; rest_s?: number; group?: number | null; kind?: string; block?: string; blockName?: string; geraet?: string | null; muskeln?: string[]; art?: KarateArt; modus?: KarateModus; ref?: string };
export function ausItems(name: string, roh: unknown): Entwurf {
  let e: Entwurf = { name, bloecke: [], items: [] };
  const ids = new Map<string, Block>();
  for (const r of (Array.isArray(roh) ? roh : []) as Roh[]) {
    if (!r?.exercise) continue;
    const key: BlockKey = BLOCK_REIHE.includes(r.block as BlockKey) ? (r.block as BlockKey) : r.kind === "karate" ? "karate" : "kraft";
    let b = ids.get(key);
    if (!b) { [e, b] = blockFuer(e, key); ids.set(key, b); }
    e.items.push({
      id: neueId(), block: b.id, kind: r.kind === "karate" ? "karate" : "kraft", name: r.exercise, geraet: r.geraet ?? null, muskeln: r.muskeln ?? [],
      sets: r.sets ?? 3, reps: r.reps ?? 10, kg: r.kg ?? 0, rest_s: r.rest_s ?? 90, art: r.art, modus: r.modus, ref: r.ref, gruppe: r.group ?? null,
    });
  }
  return ordnen(e);
}

export const karateWert = (x: Pick<Eintrag, "modus" | "reps" | "sets">): string =>
  x.modus === "zeit" ? `${x.reps >= 60 ? `${Math.round(x.reps / 60)} min` : `${x.reps} s`}${x.sets > 1 ? ` × ${x.sets}` : ""}` : x.modus === "durchgang" ? `${x.reps} Durchgänge` : `${x.sets} × ${x.reps} Wdh.`;
