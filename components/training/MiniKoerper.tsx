import { Halb, HINTEN, VORNE } from "@/components/training/kraft/MuskelKarte";
import { KARTE_HINTEN, KARTE_VORNE } from "@/lib/muskeln";

// Kleine Körperfigur (dieselbe Silhouette wie Körperkarte und Muskelkarte) mit den Muskeln der Einheit in Slate-Blau.
// Zeigt die Seite, auf der mehr beansprucht wird. stufen: 0 bis 1 je Muskelgruppe.
export default function MiniKoerper({ stufen }: { stufen: Record<string, number> }) {
  const summe = (keys: readonly string[]) => keys.reduce((a, k) => a + (stufen[k] ?? 0), 0);
  const hinten = summe(KARTE_HINTEN) > summe(KARTE_VORNE);
  const formen = hinten ? HINTEN : VORNE;
  const keys = hinten ? KARTE_HINTEN : KARTE_VORNE;
  return (
    <svg className="mini-koerper" viewBox="40 0 120 250" aria-hidden="true">
      <defs>
        <linearGradient id="mini-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--figur-1)" /><stop offset=".55" stopColor="var(--figur-2)" /><stop offset="1" stopColor="var(--figur-3)" />
        </linearGradient>
      </defs>
      <g fill="url(#mini-fill)" stroke="var(--figur-rand)" strokeWidth="1" strokeLinejoin="round">
        <path d="M95 31C95 36 94 38 92 41L108 41C106 38 105 36 105 31Z" />
        <Halb />
        <g transform="translate(200 0) scale(-1 1)"><Halb /></g>
        <ellipse cx="100" cy="23" rx="12.5" ry="15" />
      </g>
      {keys.map((k) => {
        const [cx, cy, rx, ry] = formen[k];
        const s = stufen[k] ?? 0;
        if (s <= 0) return null;
        return (
          <g key={k} fill="var(--training-fg)" fillOpacity={0.25 + s * 0.65} stroke="none">
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
            <ellipse cx={200 - cx} cy={cy} rx={rx} ry={ry} />
          </g>
        );
      })}
    </svg>
  );
}
