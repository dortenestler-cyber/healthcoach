"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { AKTIONEN, useSchnellaktionen, type Aktion } from "@/lib/schnellaktionen";
import { oeffneBlatt } from "@/lib/useBlatt";
import { useDrinks } from "@/lib/useDrinks";

// ＋ in der Mitte der Leiste (Paket D, Pitch „Erfassen ist eine Handlung“): öffnet einen Halbmond aus kleinen Kreisen über dem Knopf.
// Höchstens fünf Schnellaktionen, von dir gewählt (Einstellungen › Schnellaktionen), der letzte Kreis ist „Alles erfassen“.
// Nur Symbole; der Name steht darüber, solange ein Kreis berührt oder fokussiert ist. Ein Tipp führt die Aktion aus.
const R = 116; // Radius des Halbmonds in px
const KREIS = 52;

export default function PlusFaecher() {
  const pathname = usePathname();
  const router = useRouter();
  const [offen, setOffen] = useState(false);
  const [aktiv, setAktiv] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: string; text: string } | null>(null);
  const [keys] = useSchnellaktionen();
  const heute = new Date().toLocaleDateString("sv-SE");
  const drinks = useDrinks(heute);

  const liste: (Aktion | { key: "alles"; label: string; icon: "raster"; blatt?: undefined })[] = useMemo(() => {
    let k = keys;
    // Morgens rückt der Check-in nach vorn, danach ans Ende
    const h = new Date().getHours();
    if (k.includes("checkin")) k = h < 11 ? ["checkin", ...k.filter((x) => x !== "checkin")] : [...k.filter((x) => x !== "checkin"), "checkin"];
    return [...k.map((x) => AKTIONEN.find((a) => a.key === x)!).filter(Boolean), { key: "alles" as const, label: "Alles erfassen", icon: "raster" as const }];
  }, [keys]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!offen) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && setOffen(false);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [offen]);
  useEffect(() => setOffen(false), [pathname]);

  const ausfuehren = async (a: (typeof liste)[number]) => {
    setOffen(false);
    setAktiv(null);
    if (a.key === "alles") return router.push("/tagebuch");
    if (a.key === "wasser") {
      const id = await drinks.add("wasser", 0.25);
      if (id) setToast({ id, text: "Glas Wasser eingetragen" });
      return;
    }
    if (!a.blatt) return;
    if (pathname.startsWith("/tagebuch")) oeffneBlatt(a.blatt);
    else router.push(`/tagebuch?blatt=${a.blatt}`);
  };

  const n = liste.length;
  const inTagebuch = pathname.startsWith("/tagebuch");
  return (
    <div className="plus-wrap" data-offen={offen}>
      {offen && <button type="button" className="plus-schleier" aria-label="Schließen" onClick={() => setOffen(false)} />}
      {offen && (
        <div className="plus-faecher" role="menu" aria-label="Eintragen">
          <div className="plus-name" aria-live="polite">{aktiv ?? "Eintragen"}</div>
          {liste.map((a, i) => {
            const winkel = ((165 - (n > 1 ? (i * 150) / (n - 1) : 75)) * Math.PI) / 180;
            const x = Math.round(R * Math.cos(winkel));
            const y = Math.round(-R * Math.sin(winkel));
            return (
              <button
                key={a.key}
                type="button"
                role="menuitem"
                aria-label={a.label}
                className={"plus-kreis" + (a.key === "alles" ? " plus-kreis-alles" : "")}
                style={{ ["--x" as string]: x + "px", ["--y" as string]: y + "px", ["--d" as string]: i * 28 + "ms", width: KREIS, height: KREIS }}
                onClick={() => ausfuehren(a)}
                onPointerDown={() => setAktiv(a.label)}
                onPointerEnter={() => setAktiv(a.label)}
                onFocus={() => setAktiv(a.label)}
                onBlur={() => setAktiv(null)}
              >
                <Icon name={a.icon} size={22} />
              </button>
            );
          })}
        </div>
      )}
      <button type="button" className={"plus-knopf" + (inTagebuch ? " plus-in-tagebuch" : "")} aria-label={offen ? "Eintragen schließen" : "Eintragen"} aria-expanded={offen} aria-haspopup="menu" onClick={() => setOffen(!offen)}>
        <Icon name="plus" size={26} />
      </button>
      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          <button type="button" className="btn btn-link" onClick={() => { drinks.remove(toast.id); setToast(null); }}>Rückgängig</button>
        </div>
      )}
    </div>
  );
}
