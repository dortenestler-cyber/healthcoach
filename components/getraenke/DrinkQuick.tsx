"use client";

import { useEffect, useRef, useState } from "react";
import EditSheet from "@/components/ui/EditSheet";
import { amountText, DRINK_LABEL, DRINK_PRESETS, fmtAmount, type DrinkKind, type DrinkRow, type QuickKey } from "@/lib/drinks";
import type { useDrinks } from "@/lib/useDrinks";

type Drinks = ReturnType<typeof useDrinks>;
const KINDS: DrinkKind[] = ["wasser", "kaffee", "tee", "alkohol"];
const LONG_MS = 500;

// Schnelltasten: ein Tipp trägt sofort ein (mit Rückgängig), langes Drücken oder „Mehr“ öffnet das Blatt für Getränk und Menge.
export default function DrinkQuick({ drinks, compact = false, keys = DRINK_PRESETS }: { drinks: Drinks; compact?: boolean; keys?: QuickKey[] }) {
  const [undo, setUndo] = useState<{ text: string; run: () => void } | null>(null);
  const [sheet, setSheet] = useState<{ kind: DrinkKind; amount: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const long = useRef(false);

  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(t);
  }, [undo]);

  const quick = async (kind: DrinkKind, amount: number) => {
    const id = await drinks.add(kind, amount);
    if (id) setUndo({ text: `${DRINK_LABEL[kind]} ${amountText(kind, amount)} eingetragen`, run: () => drinks.remove(id) });
  };
  const down = (p: QuickKey) => {
    long.current = false;
    timer.current = setTimeout(() => {
      long.current = true;
      setSheet({ kind: p.kind, amount: p.amount });
    }, LONG_MS);
  };
  const up = (p: QuickKey) => {
    if (timer.current) clearTimeout(timer.current);
    if (!long.current) quick(p.kind, p.amount);
  };
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    long.current = true;
  };

  const step = sheet?.kind === "wasser" ? 0.05 : 1;
  const save = async () => {
    if (!sheet) return;
    const s = sheet;
    setSheet(null);
    await quick(s.kind, s.amount);
  };

  return (
    <>
      <div className={"drink-keys" + (compact ? " drink-keys-compact" : "")}>
        {keys.map((p) => (
          <button
            key={p.label + p.amount}
            type="button"
            className="drink-key"
            onPointerDown={() => down(p)}
            onPointerUp={() => up(p)}
            onPointerLeave={cancel}
            onPointerCancel={cancel}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                quick(p.kind, p.amount);
              }
            }}
          >
            <strong>{p.sub}</strong>
            <span>{p.label}</span>
          </button>
        ))}
        <button type="button" className="drink-key" onClick={() => setSheet({ kind: "wasser", amount: 0.25 })}>
          <strong>＋</strong>
          <span>Mehr</span>
        </button>
      </div>
      <EditSheet title="Getränk eintragen" open={!!sheet} onClose={() => setSheet(null)} onSave={save} saveLabel="Eintragen">
        {sheet && (
          <>
            <div className="pills wrap">
              {KINDS.map((k) => (
                <button key={k} type="button" className="pill pill-sm" aria-pressed={sheet.kind === k} onClick={() => setSheet({ kind: k, amount: k === "wasser" ? 0.25 : 1 })}>
                  {DRINK_LABEL[k]}
                </button>
              ))}
            </div>
            <div className="weight-entry">
              <button type="button" className="weight-step" aria-label="Weniger" onClick={() => setSheet({ ...sheet, amount: Math.max(step, Math.round((sheet.amount - step) * 100) / 100) })}>−</button>
              <div className="weight-value">
                <span className="big-number">{sheet.kind === "wasser" ? fmtAmount(Math.round(sheet.amount * 1000)) : fmtAmount(sheet.amount)}</span>
                <span className="meta">{sheet.kind === "wasser" ? "ml" : sheet.kind === "alkohol" ? "Gläser" : "Tassen"}</span>
              </div>
              <button type="button" className="weight-step" aria-label="Mehr" onClick={() => setSheet({ ...sheet, amount: Math.round((sheet.amount + step) * 100) / 100 })}>+</button>
            </div>
          </>
        )}
      </EditSheet>
      {undo && (
        <div className="toast" role="status">
          <span>{undo.text}</span>
          <button
            type="button"
            className="toast-action"
            onClick={() => {
              undo.run();
              setUndo(null);
            }}
          >
            Rückgängig
          </button>
        </div>
      )}
    </>
  );
}

export type { DrinkRow };
