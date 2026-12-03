# Übergabe · Oberfläche (OF)
Belegt: frei
Zuletzt aktualisiert: 2026-12-03 · Sitzung: https://claude.ai/code/session_017zWr1V3fV7iiYF1qPeUazU

## Gesundheit neu, Etappe 1 (PR 230, Entwurf)
- Überblick ohne Reiter: Coach-Hinweis, Mini-Rosette Einnahmen (`EinnahmenRosette`, später durch die Mini-Rosette aus PR 229 ersetzbar), Zeitstrahl (`Zeitstrahl`, Spuren Einnahmen, Beschwerden, Krank, Gewicht nur mit Daten, Zyklusband, 7 T · 30 T · 3 M), Körperkarte (`KoerperKarte`) nur mit aktiver Verletzung oder Beschwerde in 14 Tagen, Krankheit nur wenn aktiv, „Was dir guttut“ als Zeilen (`factor-table`), Dein Monat, Muster, Themen-Zeilen.
- Unterseiten (Medikamente, Krank & verletzt, Körper) bleiben vorerst unverändert, nur mit Zurück-Link statt Reitern.
- Nächster Schritt: Etappe 2 (Medikamente, Krank & verletzt auf die Detailvorlage), Etappe 3 (Körper, Muster, Dein Monat). Zeitstrahl ist nur mit Beispiel-Mockup, nicht mit echten Daten angesehen.

## Automatischer Coach-Vorschlag zum Plan (Entwurf, Konzept: /mnt/project-files/trainingsplan/konzept-coach-vorschlag.md)
- `lib/planVorschlag.ts`: Vorprüfung ohne KI (`vorpruefung`: Infekt oder Pause, Krankheit oder Verletzung betrifft Einheit, Readiness „Erholen“; im Modus Normal zusätzlich „Behutsam“ oder Symptome plus niedrige HRV nach dem Check-in). Nur bei Abweichung ein Aufruf über `wocheAnpassen` (Modus `plan`, keine Funktionsänderung). Höchstens 1 Vorschlag pro Tag, 15 Aufrufe im Monat, nur Einheiten der nächsten 3 Tage, nach zweimal „Nicht jetzt“ nur noch Warnstufe. Speicher: `settings.data.planVorschlag`, Modus in `planVorschlagModus` (aus, warn, normal; Standard warn).
- `PlanVorschlagKarte`: Karte oben auf dem Plan, einzeilig in „Heute steht an“. Einstellungen › Coach: „Vorschläge zum Trainingsplan“. Kein Push. Ohne Coach oder bei Fehler ein Satz nach festen Regeln, nicht gezählt.
- Offen: Auslöser „nach erfasstem Training“ und „Periode verschoben“, Push.

## Trainingsplan mit Zeitstrahl, Kalender und Coach (Entwurf, Konzept in /mnt/project-files/trainingsplan/)
- `PlanView`: Reiter Zeitstrahl (Standard, Wahl wird im Browser gemerkt) und Kalender. `PlanDarstellung.tsx`: Wochenbalken mit Phasenband, Zeitstrahl, Kalender. Phase je Tag über `projectedPhase` aus dem Tagebuch.
- `PlanBlatt.tsx`: Einheit antippen, Warum als Coach-Sprechblase, Schnellantworten, Freitext, Vorschau alt/neu, erst nach „Änderung übernehmen“ gespeichert. „Auslassen“ geht ohne Coach.
- Coach ändert eine Woche über den bestehenden Modus `plan` (keine Änderung an Supabase-Funktionen, keine Migration): `wocheAnpassen` in `lib/trainingsplan.ts`. Geänderte Woche zieht bereits eingetragene Plan-Einheiten im Kalender nach (`kalenderNachziehen`).
- Karte „Passt der Plan zu heute?“ oben: Coach prüft die aktuelle Woche auf Tipp. Automatischer Vorschlag nach Check-in oder Training ist noch offen.
- Nicht im Browser geprüft (keine Anmeldung in der Sandbox): `tsc`, `npm run build`.

## Gesundheit neu, Etappe 2 (Medikamente, Krank & verletzt)
- Medikamente: `MedsUebersicht` oben (Mini-Rosette Einnahmen heute, Zeilen zum Abhaken, Zeitstrahl je Mittel mit Bedarfs-Spuren), Bedarfs-Balken mit Satz als Überschrift, Erklärsatz entfallen.
- Krank & verletzt: `KrankUebersicht` oben (Zeitstrahl je Krankheit und Verletzung, nur mit Einträgen im Zeitraum); Körperkarte bleibt in `InjurySection`, sobald eine Verletzung läuft.
- Nächster Schritt: Etappe 3 (Körper, Muster, Dein Monat). Nicht mit echten Daten angesehen.

## Gesundheit neu, Etappe 3 (Körper)
- Körper: `KoerperUebersicht` oben (Zeitstrahl mit Zyklusband, Spuren Zucken, Gewicht, Bauchumfang, nur mit Werten im Zeitraum). Gewichts- und Umfang-Karten, Fitnessalter und Waden bleiben darunter wie bisher.
- Muster und Dein Monat wurden schon in Etappe 1 auf der Übersicht neu geordnet. Gesundheit-Umbau damit abgeschlossen. Nicht mit echten Daten angesehen.

## Detailseiten im neuen UI, Teil 1 (3.12., Entwurfs-PR, Wunsch der Nutzerin)
- `MiniRosette` (`components/ui/`) ersetzt den großen Ring und den Halbbogen auf den sechs Ring-Seiten (Readiness, Schlaf, Belastung, Stress, Energie, Intensität): dünner Ring mit Zahl und Wort, drumherum ein Blatt je Tag der letzten 28 Tage (`lib/detailBlaetter.ts`), Tippen auf ein Blatt wählt den Tag. `DetailKopf` bündelt das, `DetailTag` zeigt das Datum mit ‹ ›.
- Satz steht ohne Kasten direkt unter der Rosette (`ExplainCard plain`), Kacheln von Schlaf in der Karte „Zusammensetzung“.
- Verlauf unter der Seite: Ansichts-Chips Kurve · Bereich · Phasen · Monat entfallen, alle Karten stehen untereinander, nur das Zeitraum-Segment bleibt (`VerlaufView`).
- Teil 2 offen: Messwert-Seiten (HRV, Ruhepuls …) und Gewohnheiten in dieselbe Vorlage. Nicht im Browser geprüft (nur `tsc`, `npm run build`).
- Konzept und Mockup: Projektdatei `detailseiten/mockup.html`.
