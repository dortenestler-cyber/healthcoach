
## Detailseiten im neuen UI, Teil 1 (3.12., Entwurfs-PR, Wunsch der Nutzerin)
- `MiniRosette` (`components/ui/`) ersetzt den großen Ring und den Halbbogen auf den sechs Ring-Seiten (Readiness, Schlaf, Belastung, Stress, Energie, Intensität): dünner Ring mit Zahl und Wort, drumherum ein Blatt je Tag der letzten 28 Tage (`lib/detailBlaetter.ts`), Tippen auf ein Blatt wählt den Tag. `DetailKopf` bündelt das, `DetailTag` zeigt das Datum mit ‹ ›.
- Satz steht ohne Kasten direkt unter der Rosette (`ExplainCard plain`), Kacheln von Schlaf in der Karte „Zusammensetzung“.
- Verlauf unter der Seite: Ansichts-Chips Kurve · Bereich · Phasen · Monat entfallen, alle Karten stehen untereinander, nur das Zeitraum-Segment bleibt (`VerlaufView`).
- Teil 2 offen: Messwert-Seiten (HRV, Ruhepuls …) und Gewohnheiten in dieselbe Vorlage. Nicht im Browser geprüft (nur `tsc`, `npm run build`).
- Konzept und Mockup: Projektdatei `detailseiten/mockup.html`.
