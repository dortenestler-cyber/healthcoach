// Mini-Rosette für die Einnahmen: dünner Ring mit Zahl und Wort, ein Blatt je Tag der letzten 28 Tage
// (Länge und Helligkeit = Anteil der Einnahmen, heute oben).
const SIZE = 230;
const C = SIZE / 2;
const R = SIZE * 0.27;

export default function EinnahmenRosette({ tage, zahl, wort, anteil }: { tage: (number | null)[]; zahl: string; wort: string; anteil: number }) {
  const n = tage.length;
  return (
    <div className="mini-rosette">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`${zahl} ${wort}`}>
        <circle cx={C} cy={C} r={R} fill="none" style={{ stroke: "var(--ring-track)" }} strokeWidth={3} />
        <circle cx={C} cy={C} r={R} fill="none" style={{ stroke: "var(--sleep)" }} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * R * anteil} 999`} transform={`rotate(-90 ${C} ${C})`} />
        {tage.map((v, i) => {
          const a = -Math.PI / 2 + ((i - (n - 1)) * 2 * Math.PI) / n;
          const r0 = R + 12;
          const len = 8 + (v ?? 0.15) * SIZE * 0.17;
          const last = i === n - 1;
          return (
            <line
              key={i}
              x1={C + r0 * Math.cos(a)}
              y1={C + r0 * Math.sin(a)}
              x2={C + (r0 + len) * Math.cos(a)}
              y2={C + (r0 + len) * Math.sin(a)}
              style={{ stroke: "var(--sleep)" }}
              strokeOpacity={last ? 1 : v === null ? 0.15 : 0.25 + v * 0.6}
              strokeWidth={last ? 5 : 4}
              strokeLinecap="round"
            />
          );
        })}
        <text x={C} y={C + 4} textAnchor="middle" fontSize={40} fontWeight={700} style={{ fill: "var(--text)", fontVariantNumeric: "tabular-nums" }}>{zahl}</text>
        <text x={C} y={C + 26} textAnchor="middle" fontSize={14} style={{ fill: "var(--muted)" }}>{wort}</text>
      </svg>
    </div>
  );
}
