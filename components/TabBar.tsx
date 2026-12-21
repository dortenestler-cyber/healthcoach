"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { useHealthBadge } from "@/lib/navBadges";
import PlusFaecher from "@/components/PlusFaecher";
import { useFeatures } from "@/lib/prefs";

export const tabs = [
  { href: "/", label: "Heute", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/tagebuch", label: "Tagebuch", icon: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11" },
  { href: "/getraenke", label: "Getränke", icon: "M12 3.5C9 7.5 6.5 10.5 6.5 14a5.5 5.5 0 0 0 11 0c0-3.5-2.5-6.5-5.5-10.5z" },
  { href: "/training", label: "Training", icon: "M9 6a3 3 0 0 1 6 0M7 9h10l1 10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" },
  { href: "/zyklus", label: "Zyklus", icon: "M12 3a9 9 0 1 0 9 9M12 3a9 9 0 0 1 9 9M12 7v5l3 2" },
  { href: "/gesundheit", label: "Gesundheit", icon: "M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14zM5 19l8.5-8.5" }, // Blatt: Wohlbefinden, Pflege
];

// Zyklus nur, wenn er eingerichtet ist (Funktionen)
// Mit Zyklus ist die Startseite der Zyklus: der Reiter „Heute“ heißt dann „Zyklus“, der eigene Reiter entfällt.
export function useTabs() {
  const feat = useFeatures();
  const zyklus = tabs.find((t) => t.href === "/zyklus")!;
  if (!feat.zyklus) return tabs.filter((t) => t.href !== "/zyklus");
  return tabs.filter((t) => t.href !== "/zyklus").map((t) => (t.href === "/" ? { ...t, label: zyklus.label, icon: zyklus.icon } : t));
}

// Start und Zyklus-Seiten gehören zum selben Reiter
export const startAktiv = (pathname: string) => pathname === "/" || pathname.startsWith("/zyklus") || pathname.startsWith("/heute");

export default function TabBar() {
  const pathname = usePathname();
  const shown = useTabs().filter((t) => t.href !== "/tagebuch" && t.href !== "/getraenke");
  const mitte = shown.findIndex((t) => t.href === "/training") + 1;
  const health = useHealthBadge();
  return (
    <nav className="tabbar" aria-label="Hauptnavigation">
      <div className="tabbar-inner">
        {shown.map((t, idx) => {
          const active = t.href === "/" ? startAktiv(pathname) : pathname.startsWith(t.href);
          return (
            <Fragment key={t.href}>
            {idx === mitte && <PlusFaecher />}
            <Link href={t.href} className="tab" aria-current={active ? "page" : undefined}>
              <span className="nav-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={t.icon} />
                </svg>
                {t.href === "/gesundheit" && health > 0 && (
                  <span className="nav-badge" aria-hidden="true">
                    {health}
                  </span>
                )}
              </span>
              <span>{t.label}</span>
              {t.href === "/gesundheit" && health > 0 && <span className="sr-only">, {health} neu</span>}
            </Link>
            </Fragment>
          );
        })}
      </div>
    </nav>
  );
}
