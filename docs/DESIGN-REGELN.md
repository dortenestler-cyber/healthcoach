# Designregeln (fest)

Diese Entscheidungen hat die Nutzerin getroffen. Jeder Umbau liest diese Datei vorher. Abweichen nur mit ausdrücklichem OK der Nutzerin, dann Datei und Tests im selben Pull Request anpassen. Ergänzend: `CLAUDE.md` (Abschnitt Design), `docs/farb-und-designkonzept.md`, `docs/design-konzept-dunkel.md`.

## Fest verdrahtet (geprüft von `tests/design/`)
- **Banner** (`components/ui/Toast.tsx`, Klasse `.toast`): alle Meldungen oben, unter der Statusleiste (Safe Area), mittig, in Sage-Glas. Direkt im `body` (Portal), nie in einer Karte: Glas-Karten verschieben `position: fixed`.
- **Coach-Zeile** (`.coach-fab`, am iPhone, wie Bevel): Glas-Zeile „Frag den Coach etwas“, 52 px hoch, 20 px Rand links und rechts, direkt über der Tab-Leiste. Ab 768 px bleibt es der runde Knopf unten rechts. Die Position steht nur an dieser einen Stelle in `app/globals.css`. Gemeinsame Positions-Stile nie ersetzen oder umbenennen, ohne `npm run test:design` zu laufen.
- **Tab-Leiste** (`.tabbar`): unten, freie Glas-Pille mit Zyklus (Start) · Tagebuch · Training · Gesundheit, das runde + als eigener Knopf rechts daneben.
- **Hintergrund** (`Ruhe`, `.ruhe-bg`): ruhiger, dunkler Verlauf hinter allen Seiten, ohne Wetterszene und ohne Animation.
- **Liquid Glass** auf allen Seiten (`--glass-*`).

## Gestaltung
- Auf dem iPhone immer dunkel. Am Computer (ab 768 px) gibt es zusätzlich eine helle Ansicht, Schalter in der Seitenleiste (`html[data-theme="light"]`, `lib/theme.ts`); Standard bleibt dunkel. Farben und Abstände nur über Variablen in `app/globals.css`.
- Auswahl und aktive Zustände in dezentem Schiefergrau, keine bunten Auswahlfarben.
- Keine Ansichts-Auswahl-Chips (Kurve/Bereich/Monat): ein Zeitraum-Segment genügt.
- Werte stehen untereinander, nicht nebeneinander gequetscht.
- Blöcke nur einblenden, wenn sie gebraucht werden (Leerzustand statt leerer Karte).
- Tap-Ziele mindestens 44 px, Kontrast mindestens AA.
- Farben haben feste Bedeutung und stehen nie allein, immer mit Text.
- Kleine Anpassungen gebündelt in einem Pull Request.

## Schutz vor Ausrutschern
1. `npm run test:design` baut die App und vergleicht Bildschirmfotos (iPhone-Format: Heute, Tagebuch, Training, Zyklus, Gesundheit, Banner) mit den Referenzbildern in `tests/design/referenz/`. Dazu Messungen der festen Positionen (`tests/design/regeln.spec.ts`).
2. In GitHub läuft das bei jedem Pull Request (Workflow „Design-Test“). Rot heißt: nicht mergen.
3. Daten sind erfunden (`tests/design/mock.ts`): Supabase antwortet leer, Zeit und Wetter stehen fest. Die Bilder zeigen daher Leerzustände; Layout, Banner, Coach-Knopf und Leiste sind geprüft, nicht Inhalte.
4. Die Referenzbilder stammen aus GitHub (Linux). Lokal weichen Schrift und Kanten leicht ab, dann Bildvergleiche dort nicht beachten; die Messungen in `regeln.spec.ts` gelten überall.
5. Funktionstests (`tests/design/funktion.spec.ts`): wichtige Abläufe gegen eine Datenbank-Attrappe mit Speicher (`tests/design/db.ts`). Aktuell: Getränk eintragen und rückgängig, Training einplanen und löschen. Neue Abläufe dort ergänzen; die Attrappe versteht select, insert, update, delete und Upsert.
6. Hat die Nutzerin eine Änderung am Aussehen gewollt: Referenzbilder erneuern (in GitHub unter Actions › Design-Test › „Run workflow“ mit Haken „Referenzbilder erneuern“, der Lauf schreibt sie in den Zweig) und die neuen Bilder im selben Pull Request mitprüfen.
