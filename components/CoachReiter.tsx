import Link from "next/link";

// Reiter in Coach: Chat · Hinweise · Gedächtnis (Auswahl in Schiefergrau)
const TABS = [
  { href: "/coach", label: "Chat" },
  { href: "/coach/hinweise", label: "Hinweise" },
  { href: "/coach/gedaechtnis", label: "Gedächtnis" },
];

export default function CoachReiter({ aktiv }: { aktiv: string }) {
  return (
    <nav className="coach-reiter" aria-label="Coach">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === aktiv ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
