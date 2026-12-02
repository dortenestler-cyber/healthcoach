// Glas, das sich füllt. Zahl und Wort stehen immer daneben.
export default function DrinkGlass({ pct, className = "" }: { pct: number; className?: string }) {
  const h = 92 * (Math.max(0, Math.min(100, pct)) / 100);
  return (
    <svg className={"drink-glass " + className} viewBox="0 0 80 110" aria-hidden="true">
      <defs>
        <clipPath id="glass-clip">
          <path d="M10 8h60l-5 84a12 12 0 0 1-12 11H27a12 12 0 0 1-12-11z" />
        </clipPath>
      </defs>
      <rect x="0" y={101 - h} width="80" height={h + 2} className="drink-glass-fill" clipPath="url(#glass-clip)" />
      <path d="M10 8h60l-5 84a12 12 0 0 1-12 11H27a12 12 0 0 1-12-11z" className="drink-glass-edge" />
    </svg>
  );
}
