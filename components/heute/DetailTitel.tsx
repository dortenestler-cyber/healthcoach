import Link from "next/link";

// Titelzeile der Detailseiten: Zurück, Name in Großbuchstaben, Verlauf in der Bereichsfarbe (wie auf den Ring-Seiten)
export default function DetailTitel({ title, back, backLabel, glow = "gesundheit" }: { title: string; back: string; backLabel: string; glow?: "heute" | "gesundheit" | "training" | "stress" }) {
  return (
    <header className="detail-head">
      <div className="page-glow" data-tone={glow} aria-hidden="true" />
      <div className="detail-head-row">
        <Link href={back} className="detail-back" aria-label={`Zurück zu ${backLabel}`}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <h1 className="detail-title">{title}</h1>
        <span className="detail-back" aria-hidden="true" />
      </div>
    </header>
  );
}
