# Übergabe · Oberfläche (OF)
Belegt: frei

## Aufräumen (23.12., keine Migration)
- Entfernt: vier ungenutzte Komponenten (`Placeholder`, `KrankRow`, `KarateStand`, `ZielStandKurz`), unbenutzte Importe und Variablen, 13 ungenutzte Exporte in `lib/` und `components/`, 131 CSS-Regeln in `globals.css`, die keine Klasse im Code mehr trifft. Aussehen unverändert (Seitenbilder vor und nach dem Aufräumen gleich).

## Journal ersetzt das Tagebuch (22.12., Pakete 2 und 3, keine Migration)
- Konzept: Projektordner `journal-bevel/`. Route bleibt `/tagebuch` (Links, Mitteilungen, Uhr), Tab und Seitenleiste heißen „Journal“. `components/JournalView.tsx` ersetzt `TagebuchView`; Wochenleiste, Dreifach-Schalter, Alkohol-Blatt in `components/journal/`, Hilfen in `lib/journal.ts`.
- Speichert `habit_answers` (Ja/Nein) und `influences` (nur Ja) zusammen. Gruppen: Morgens (Check-in, Gewicht, Medikamente), Tagsüber (Alkohol als Zahl, Getränke, Training, Gewohnheiten), Abends (Abschluss, Sauna), Körper (Periode, Krank, Prämenstruelle Symptome nur in der späten Lutealphase, Eisprung-Zeichen nur im Eisprung-Fenster, Symptome, Anzeichen, Hitzewallungen, Muskelkrämpfe). „Krank“ und „Prämenstruelle Symptome“ stehen nur in `habit_answers`.
- Einblicke: `/tagebuch/einblicke` (`EinblickeView`), je Gewohnheit Mit/Ohne gegen Schlafwert oder HRV der Nacht danach, 90 Tage, ab 5 Tagen je Seite.
- Nicht gebaut: Gruppe je Gewohnheit wählbar (feste Zuordnung, eigene unter Tagsüber), Schalter „strenge Auswertung“, `zyklusSeite.ts`, `stimmung.ts`, `ursachen.ts`, `muster.ts` rechnen noch mit `influences`. Nicht auf dem iPhone geprüft. Referenzbilder der fünf Seiten erneuert (Tab „Journal“, Journal-Seite).

## Zyklus als Start (21.12., keine Migration, Referenzbilder erneuert; 22.12. nach Mockup überarbeitet: Ring mit inneren Bögen, Werte-Reihe, Phasen-Kasten, Liste HRV/Ruhepuls/nächste Periode, Training mit Vorschlag und Belastung der Woche gegen Phase, Gesundheit mit Symptom-Balken. Heute-Karten Getränke und „Heute steht an“ entfallen mit Zyklus, Getränke über /getraenke)
- Mit eingeschaltetem Zyklus ist die Startseite der Zyklus: Reiter „Heute“ heißt „Zyklus“ (`useTabs` in `TabBar.tsx`), der eigene Zyklus-Reiter entfällt, `/zyklus` bleibt als Detail („Zyklus im Detail ›“) und zählt zum selben Reiter (`startAktiv`). `ZyklusStart.tsx`: Ring, Satz zur Phase, nächste Periode. Darunter vier Kacheln (Readiness, Schlaf, Belastung, Energie), „Auf einen Blick“ nur HRV und Ruhepuls, keine Letzten Aktivitäten. `PhasenBand.tsx` im `PageHead` von Training und Gesundheit. Mockup: Projektordner `zyklus-fokus/`.
- Zweiter Schritt (21.12.): HRV und Ruhepuls auf der Startseite zeigen „höher/niedriger als/wie sonst an Tag n“ (`lib/zyklusVergleich.ts`, ab 2 früheren Zyklen); Punkte am Ring für Tage mit häufigen Symptomen (Stärke ab 2 in der Hälfte der Zyklen, ab 2 Zyklen, nur mit Hitzewallungen-Funktion). Training: unter dem Band steht der Phasenvorschlag aus `PHASES` (Art, Anstrengung). Nicht auf dem iPhone geprüft.

## Kalender in Heute (18.12., Paket 1 (a), keine Migration)
- Der Kalender hat keine eigene Seite mehr: `/?kalender=1&von=…&tag=…` zeigt `KalenderView` anstelle von Heute (`app/page.tsx`), Tab „Heute“ bleibt aktiv. Alle Einstiege (Datum, Kalender-Symbol, Training, Zyklus, Tagebuch) zeigen dorthin; `/kalender` leitet nur um.
- Nicht auf dem iPhone geprüft.
## Fokusansicht Kraft: Reste (18.12., keine Migration)
- `LiveEinheit.tsx`: Wischen (links/rechts, > 70 px) auf der Übung oder Tipp auf den Titel öffnet die Einheitsliste (`Anordnen`). Rückgängig-Streifen jetzt auch nach „Satz abgehakt“ (5 s, nimmt Satz und Pause zurück). Pausenkarte ersetzt durch schmales Pausenband mit −15/+15 über dem Tastenblock (`oben` in `Tastenblock.tsx`), ohne Block fest unten (`.kraft-stapel`).
- Migration `20261215090000_planned_sessions_mehrfach`: lief am 11.12. im Workflow „Supabase-Migrationen ausführen“ (Lauf zu PR 294), erfolgreich. Zweite Einheit je Sportart und Tag ist damit möglich.
- Nicht gebaut: Übung tauschen in der Liste, Karate-Abhaken in der Fokusansicht. Nicht auf dem iPhone geprüft. Referenzbild Training im Design-Test muss erneuert werden.

## Training: Übersicht und Fokusansicht (18.12., Pakete 2 und 3, keine neue Migration)
- Übersicht: Heute-Karte, Woche, Zuletzt, dann drei Zeilen (Plan und Vorlagen, Übungen, Auswertung). Reiter-Auswahl, Aktionszeilen und Sportart-Kacheln sind weg; die Kacheln stehen jetzt am Ende der Auswertung (`?t=auswertung`, mit „‹ Training“). Mehrere Einheiten je Tag: Migration `20261215090000_planned_sessions_mehrfach` lag schon im Repo (AUFGABEN.md).
- Fokusansicht: `.fokus` blendet Leiste, Seitenleiste, Coach-Knopf und Coach-Spalte aus (`globals.css`), Himmel steht auf `/training/fokus` und `/training/kraft` still. Kraft: `LiveEinheit` in `.fokus`, Kopf und Zurück-Link nur ohne laufende Einheit. Bouldern und Ausdauer: neue Seite `/training/fokus` (`FokusEinheit.tsx`: Zeit, Beenden, Anstrengung; Bouldern mit Grad und Ergebnis), legt die Einheit in `planned_sessions` ab (Plan-Einheit erledigt oder neue). Heute-Karte: „Starten“ für beide, „Läuft … Weiter“ bei laufender Einheit.
- Nicht gebaut: Wischen auf die Einheitsliste, Rückgängig-Streifen, Pausenband über dem Tastenblock (Pausenkarte besteht), Karate-Abhaken in der Fokusansicht. Nicht auf dem iPhone geprüft. Referenzbild Training im Design-Test muss erneuert werden.

## App schlanker, Paket 1 (18.12., keine Migration)
- Konzept: Projektordner `app-schlank/`. Leiste, Muster-Umleitung, Coach-Reiter und fünf Einstellungsgruppen standen schon. Neu nur: Seitenleiste am Computer ohne „Getränke“ (Heute-Karte und Tagebuch führen hin). Kalender öffnet schon über das Datum auf Heute.
- Nächster Schritt: Training (Übersicht, Fokusansicht Kraft), nach Freigabe.


## Readiness-Kopf Variante B (17.12., keine Migration)
- Auch Heute: Readiness-Karte zeigt dieselbe Skala (`ReadinessSkala`), Wochenlinie entfällt.
- Detailseite Readiness: `components/heute/ReadinessKopf.tsx` ersetzt die 28 Säulen durch Zahl, Wort und eine Skala 0–10 mit eigenem Bereich der letzten 30 Tage (15.–85. Prozent, Mitte; ab 7 Werten). Vorlage: Projektdatei `readiness-darstellung/mockup.html`, Variante B. Heute unverändert.
- Wartet auf: Prüfung auf dem iPhone, Referenzbilder (Design-Test).

## Statt Rosette: Heute als Kacheln, Detailseiten mit Säulen (16.12., Entwurfs-PR, keine Migration)
- Heute: `HeuteKacheln.tsx` ersetzt Rosette und „Dein Tag“-Rondell (`RingRow` entfällt): Readiness-Karte mit 7-Tage-Linie, Kacheln je Wert (Zyklus, Energie, Schlaf, Belastung, Stress), Intensität als Balken. Der Satz darunter gehört immer zur Readiness.
- Detailseiten: `WertKopf.tsx` (große Zahl, Wort, 28 Säulen, Tipp wählt den Tag) ersetzt `MiniRosette` in `DetailKopf`, `MesswertKopf` und `HabitDetail`. Belastung: Zahl plus `BelastungKurve.tsx` (Kurve über den Tag mit Zielband, Rechnung in `lib/belastungVerlauf.ts`: Training nach Einheitszeit, Alltag nach Schritten je Stunde, Form geschätzt, Ende = Tageswert).
- Unverändert: Zyklus-Rosette und Jahresring, Einnahmen-Rosette (Dodo hat dazu nichts gesagt).
- Wartet auf: Referenzbilder erneuern (Workflow „Design-Test“ › Run workflow › erneuern), Prüfung auf dem iPhone.

## Kalender neu (14.12., Entwurfs-PR #312, beide Rollen in einer Sitzung)
- Zentraler Kalender (`/kalender`) ist die Vorausschau: `Monatskalender` mit `fest` (keine Chips, keine Legende, nur Zyklus und Training), Zeichen Hinweis (Raute, Amber) und Termin; `CalendarSection` mit `vorschau`: „Als Nächstes“, Hinweise, Verschieben (langes Drücken auf Tag mit geplanter Einheit, dann Tipp auf neuen Tag, kein Ziehen), Termine im Tagesblatt (`TagTermine`). Reine Rechnung in `lib/kalenderHinweise.ts`, Termine in `lib/kalenderTermine.ts`, Migration `20261219090000_kalender_termine`. Konzept: Projektordner `kalender-neu/`.
- Nicht gebaut: erwartete Periode im Kalender-Abo (PR 289 noch offen), echtes Ziehen. Nicht auf dem iPhone geprüft.
- Wartet auf: Merge und Migration (AUFGABEN.md).

## Coach mit Gedächtnis (13.12., Entwurfs-PR, beide Rollen in einer Sitzung)
- `lib/ursachen.ts` (reine Rechnung: Abweichung vom Bereich, Gründe vom Vortag mit Stufe wirkt / zu früh / kein Unterschied, Vergleich innerhalb derselben Zyklusphase, ab 5 Nächten, Test in Standardfehlern), `components/heute/UrsachenKarte.tsx` (Detailseiten Schlaf und Readiness), `components/ui/CoachUrsachen.tsx` (in `AuthGate`, legt Hinweise `ursache` und `reaktion` in `coach_hinweise` ab, Banner zeigt sie; „Stimmt nicht“ und „Ok“ in `CoachBanner`), `lib/coachEintrag.ts` (Ereignis nach Eintrag in Tagebuch und Getränken), `lib/coachGedaechtnis.ts`, Seite `/coach/gedaechtnis` mit `CoachReiter` (Chat · Hinweise · Gedächtnis), „Merk dir: …“ im Chat, Gedächtnis und „Auffällig heute“ in `lib/coachContext.ts`.
- Nicht gebaut: Menge („2 Gläser“) im Banner (Mengen stehen nicht in den Auswertungsdaten), „dreimal weggewischt → seltener“, Schluss am nächsten Morgen („Nacht war wie erwartet“), Versuche (nur Anzeige). Nicht auf dem iPhone geprüft; Design-Test: dieselben 6 Bildvergleiche scheitern hier auch auf `main` (Schrift in dieser Umgebung), CI entscheidet.
- Wartet auf: Merge, Migration und Funktion `coach` (siehe AUFGABEN.md).


## Coach-Banner (12.12., keine Migration)
- `components/ui/CoachBanner.tsx` (in `AuthGate`): offene, ungelesene Hinweise aus `coach_hinweise` als Banner (Klassen `.toast .coach-banner`, Position und Glas nur in `.toast`). Ein Banner zur Zeit, Gesundheit zuerst und bleibt bis Tipp („Verstanden“ / „Mehr“), Training/Abend 6 s („Später“ / „Ansehen“), nach oben wischen schließt. Wartet, solange ein Toast läuft (`lib/toastStatus.ts`). Pro Sitzung nur einmal je Hinweis (sessionStorage). Zähler am Coach-Knopf bestand schon.
- Nicht auf dem iPhone geprüft; Referenzbild für das Banner (`banner.png`) unverändert, neue Messung in `regeln.spec.ts`.

## Designschutz (12.12., PR 306, keine Migration)
- `docs/DESIGN-REGELN.md`, Playwright in `tests/design/` (Bildvergleich + Messregeln, erfundene Daten), Workflow `design-test.yml` bei jedem PR, Referenzbilder per „Run workflow › erneuern“. Vor Umbauten Regeln lesen.

## Banner (12.12.)
- Neu `components/ui/Toast.tsx` (Portal in body, Sage-Glas, sitzt oben am Bildschirmrand (Safe Area)). Der alte Banner rutschte in Glas-Karten (backdrop-filter). Alle drei Stellen nutzen ihn (PlusFaecher, DrinkQuick, GetraenkeView).

## Training nachträglich bearbeiten (11.12., PR #300, beide Rollen in einer Sitzung)
- `Nachbearbeiten.tsx` zum vollen Blatt ausgebaut: Tag und Zeiten, Sätze (ändern, +Satz, löschen), Übungen (hinzufügen, tauschen, entfernen, nach oben/unten, Supersatz), Karate-Zeilen der Vorlage, Anstrengung, Notiz, ganze Einheit löschen. Neu `Nachtragen.tsx` (aus Garmin-Aktivität ohne Log oder leer). `garminAbgleichen` jetzt in `lib/kraftGarmin.ts`.
- Regeln: nachgetragene Sätze bekommen `done_at` = Ende der Einheit; „Karate geübt“ wird um die Differenz auf dem Tag der Einheit korrigiert (`karateSummen`/`karateDifferenz` in `lib/kraft.ts`); Zeit- oder Tagwechsel prüft Garmin neu (manuell Verbundenes bleibt, sonst „Trennen / Behalten“). Belastung kommt weiter nur aus Garmin.
- Nicht auf dem iPhone und nicht mit echten Daten geprüft, nur `tsc` und Build. Wartet auf: Migration (`workouts.karate`).

## Training planen im Tagesblatt (7.12., PR, keine Migration)
- Neues Blatt `components/tag/PlanBlatt.tsx`: Sportart (Favoriten plus Katalog), Datum, Uhrzeit, Dauer, Kraft-Vorlage, Notiz; Anlegen und Bearbeiten, Löschen. Aufruf in `TagTraining.tsx` („+ Training planen“ ab heute, „Bearbeiten“ an geplanten Einheiten). Heute zeigt Uhrzeit und Dauer.
- Grenze: je Tag und Sportart nur eine geplante Einheit (Unique in `planned_sessions`), mehr nur mit Migration. Nicht auf dem iPhone geprüft.
## Getränke nützlicher (11.12., Entwurfs-PR, beide Rollen in einer Sitzung)
- `GetraenkeView`: Schnelltasten nach Gewohnheit (`quickKeys` in `lib/drinks.ts`: „Nochmal …“, dann häufigste der letzten 30 Tage), Zeile „Trainingstag +… · Hitze +…“ unter dem Stand, Koffein-Karte (nur ab 2 Koffein-Getränken oder nach 14 Uhr; mg je Tasse in `settings.data.koffein`, Balken bis 400 mg), Tageskreise antippen öffnet Blatt mit Menge je Getränk, Schnitt 7 Tage, Eintrag antippen öffnet Blatt (Getränk, Menge, Uhrzeit, Löschen). Hitze-Zuschlag in `useDrinks` (nur heute, `useWetter`, `settings.data.hitze`). Einstellungen › Wasser & Getränke: Hitze und Koffein.
- Nicht auf dem iPhone geprüft, nur `tsc` und Build. Rückgängig-Meldung über den Tasten bewusst nicht angefasst (Sammlung „Kleine Änderungen“).

## Baukasten am Computer: eine Seite (11.12., PR 296, keine Migration)
- `/training/baukasten` ohne Reiter. Oben `WochenLeiste.tsx` (Tage als Ablage, Einheiten ziehbar, Tag oder Einheit wählen), darunter Bibliothek (Vorlagen oben, ziehbar auf einen Tag), Einheit, rechts `Folgen.tsx`. Ein DndContext in `BaukastenView.tsx`. Daten und Aktionen der Woche in `useWoche.ts` (aus der früheren `WochenAnsicht.tsx`, die entfällt).
- Layout nach Breite des Inhalts (Container-Abfrage `bk` in `globals.css`): ab 760 px Bibliothek links, ab 1100 px dritte Spalte „Folgen“; darunter Wochenleiste als Reihe zum Wischen.
- Einheit wählen lädt die verknüpfte Vorlage; „Speichern“ speichert die Vorlage und legt sie am gewählten Tag an, wenn dort noch keine Einheit mit ihr steht. Ungespeicherte Änderungen fragen vor dem Wechsel.
- Folgen: Dauer, Woche geplant, Körperfigur (`MuskelKarte`, nur wenn die Einheit Kraft hat), Erholungsraster (`lib/wochenRaster.ts`: Last und müde je Muskel und Tag aus Vorlagen und den Krafteinheiten der letzten 14 Tage, ohne Zyklusdaten). Warnung, wenn eine Einheit auf einen noch müden Muskel fällt; der Entwurf im Editor zählt live.
- Tastatur: Strg+S speichern, Strg+Z zurück, Strg+D duplizieren, Entf löschen, Alt+↑/↓ verschieben, `/` Suche, Esc. Mehrfachauswahl mit Strg/Umschalt+Klick (dann Supersatz, Duplizieren, Entfernen), Rechtsklick-Menü.
- Wartet auf: Migration „mehrere Einheiten je Tag und Sportart“ (Thread Trainingsseite, PR 294); bis dahin scheitert ein zweites Anlegen derselben Sportart am selben Tag mit Fehlermeldung. Nur Maus im Browser geprüft (Beispieldaten), nicht auf iPad/iPhone; Wochenleiste unter 700 px ist eine Wischreihe.

## Figuren für alle übrigen Übungen (4.12., PR, keine Migration)
- Neue Datei `lib/freiFiguren.ts`: 105 Figuren (Start und Ende, Haltungen nur einmal) für Körpergewicht, Kurzhantel, Langhantel, Kettlebell und die Karate-Kraftübungen. Zuordnung Name → Figur in `FREI_BILD` (mit `gerät|Name` für Abweichungen, z. B. Langhantel-Kniebeuge mit Stange im Nacken), eingebunden in `lib/uebungenKatalog.ts`. Gleiche Bewegungen teilen sich eine Figur.
- Das Gewicht in der Hand wird je Gerät gezeichnet (Kettlebell, Kurzhantel als Punkt, Langhantel als Scheibe), Körpergewicht ohne. Neu in `Pose`: zweiter Arm (`e2`, `a2`, `bell2`) für Vorderansichten.
- Stand: 269 von 269 Übungen der Bibliothek haben eine Figur. Posen sind eine erste Version aus Winkeln, nicht auf dem iPhone geprüft; Korrektur = Winkel in `FREI_FIGUREN`.

## Figuren für Maschinen und Kabel (4.12., PR, keine Migration)
- Neue Datei `lib/maschinenFiguren.ts`: 55 Übungen auf 48 Figuren (Start und Ende), Posen aus Winkeln gerechnet, dazu Maschinenteile (Sitz, Lehne, Polster, Griff, Schiene) und das Seil zum Umlenkpunkt. Zuordnung Übung → Figur in `MASCHINEN_BILD` (`lib/uebungenKatalog.ts`), Darstellung in `UebungsBild.tsx` (Teile `m`, Seil `seil`).
- Posen sind eine erste Version aus der Seitenansicht; Seitheben, Abduktion und Fly sind verkürzt dargestellt. Korrektur = Winkel in `MASCHINEN_FIGUREN`. Nicht auf dem iPhone geprüft.

## Restpunkte Krafttraining und Plan-Baukasten (4.12., Entwurfs-PR, keine Migration)
- Satz: Rekord-Abzeichen (schwerstes Gewicht, beste Wdh., geschätztes 1RM; Vergleich mit früheren Einheiten und den Sätzen davor, `rekordArt` in `lib/kraft.ts`), Lang drücken auf die Zeile öffnet Typ, Duplizieren, Löschen (Rückgängig, Nummern werden nachgezogen), Karte „Danach“ mit nächster Übung.
- Gewichtsstufen je Gerät (`GERAET_SCHRITTE`): Kettlebell springt auf echte Größen, übrige 2/2,5 (Kurzhantel), 2,5/5 (Lang, Maschine, Kabel); Wechsel im Tastenblock, gemerkt je Gerät in localStorage.
- Karate-Einträge aus der Vorlage stehen in der Einheit als eigener Block zum Abhaken; Techniken mit Wiederholungen zählen in `karate_uebung` mit (nur Üben, nicht Belastung).
- Erholungshinweis (`lib/erholungPlan.ts`): nur wenn heute eine Kraft-Einheit aus einer Vorlage geplant ist und Muskeln noch nicht erholt sind; eine Zeile unter der Einheit in Heute (nur Zeit) und eine Zeile im Coach-Kontext.
- Baukasten › Woche (`WochenAnsicht.tsx`): Vorlagen auf Tage ziehen, Einheiten verschieben (Alt/Strg = kopieren), „Wie letzte Woche“, „+“ als Weg ohne Ziehen. Speichert in `planned_sessions`; Verknüpfung Einheit ↔ Vorlage in `settings.data.planVorlagen`. „Starten“ am heutigen Tag öffnet `/training/kraft?vorlage=<id>`.
- Nicht auf iPhone/iPad geprüft, nur `tsc` und `npm run build`. Offen: Touch-Test Woche, Zifferblatt unberührt (Fitness-Alter bleibt).


## Plan-Baukasten (4.12., Entwurfs-PR #280, Konzept im Projektordner plan-baukasten/konzept.md)
- Seite `/training/baukasten` (Link auf Training › Kraft „Plan bauen“), `components/training/baukasten/` (BaukastenView, Bibliothek), Rechnung in `lib/baukasten.ts`, Stile `.bk-*` in globals.css. Neue Abhängigkeit @dnd-kit (core, sortable, utilities).
- Bibliothek (Übungen aus `useBibliothek`, Karate: Grundschule-Techniken, Kata und Kumite aus dem Prüfungsprogramm) per Tippen oder Ziehen in Blöcke (Aufwärmen · Kraft · Karate · Dehnen, nur bei Bedarf). Blöcke und Einträge ziehbar (Griff ⋮⋮), Eintrag mittig auf Kraft-Eintrag legen = Supersatz, Rückgängig (50 Schritte), Duplizieren, Bearbeiten im Blatt. Karate-Block hat eigene Farbe (Sportfarbe Karate) und Kennzeichen.
- Live-Leiste: Dauer (grobe Schätzung), Muskelbelastung (Logik `lib/muskeln.ts`), Hinweis wenn Muskeln seit dem letzten Training nicht erholt sind (bezieht sich auf jetzt, nicht auf einen Planungstag).
- Speichern in `workout_templates.items` (jsonb), keine Migration. Neue optionale Felder: kind, block, blockName, geraet, muskeln, art, modus, ref. `LiveEinheit` überspringt Karate-Einträge beim Start aus Vorlage.
- iPhone und iPad hochkant: Bibliothek als Blatt („Übung hinzufügen“), Ziehen nur an den Griffen mit kurzem Halten. Ab 1024 px Bibliothek links. Nur mit Maus im Browser getestet, Touch auf iPad und iPhone offen.
- Offen: Wochenansicht, „wie letzte Woche“, Vorlagen auf Tage ziehen (braucht Verknüpfung mit `planned_sessions`), Karate-Einträge in der laufenden Einheit abhaken, Maschinen/Kabel (PR 279 noch nicht auf main).
## Maschinen und Kabelzug in der Bibliothek (4.12., Entwurfs-PR)
- `lib/uebungenKatalog.ts`: Geräte „Maschine“ (33) und „Kabel“ (22) mit Haupt-/Nebenmuskeln; gleiche Namen mit anderem Gerät zeigen das Gerät in Klammern. Startgewicht Maschine 20, Kabel 10 kg (`LiveEinheit.tsx`), Schritt 2,5 kg.
- Migration `20261213090000_exercises_kabel` (DA/Freigabe nötig) erlaubt „kabel“ in `exercises.equipment`.
- Offen: eigene Figuren je Maschine (bisher Silhouette mit markierten Muskeln), Schritt 5 kg je Gerät.

## Krafttraining-Einheit aufgeräumt (4.12., Entwurfs-PR)
- Auswahlliste `kraft/UebungsAuswahl.tsx` (Blatt): Suche, Filter Gerät und Muskelgruppe, zuletzt benutzte oben, Favoriten zuerst, eigene Übung aus dem Suchtext. Vorher zeigte die Suche ohne Text nur Favoriten.
- Ursache der rutschenden Leiste: iOS verschiebt bei offener Tastatur feste Elemente (Tab-Leiste, Coach-Knopf) mitten in die Ansicht. Jetzt ausgeblendet bei Fokus im Eingabefeld und bei offenem Tastenblock (`body:has(...)` in globals.css).
- Kompaktere Zeilen (44 px), Auswahl Schiefergrau, Aktionen als Textknöpfe, Übungsleiste scrollt waagerecht. Nicht auf dem iPhone geprüft, nur `tsc` und `npm run build`.

## Supersätze und Übungen anordnen (4.12., Entwurfs-PR, Wunsch der Nutzerin)
- `components/training/kraft/Anordnen.tsx`: Blatt mit Karten untereinander, Auf/Ab, „Als Supersatz verbinden/lösen“; Supersatz-Übungen blau umrandet, verbunden durch eine Linie, Kürzel A1/A2. Rechnung in `lib/kraft.ts` (`verbinde`, `loese`, `verschiebe`, `gruppeBereinigen`, `gruppenLabels`, `gruppeVon`).
- Laufende Einheit: „Anordnen“ neben den Übungs-Chips; Satz abhaken springt zur nächsten Übung der Runde, Pause (und Pause-Push) erst nach der letzten. Gespeichert in `workout_sets.pos` und neuer Spalte `grp`.
- Vorlagen: „Anordnen“ neben jeder Vorlage in Aus Vorlage, speichert `items[].group` (jsonb, keine Migration nötig) und die Reihenfolge; Start aus Vorlage übernimmt beides.
- Migration `20261211090000_kraft_supersatz` (nur `grp` hinzufügen). Ohne sie arbeiten Einzelübungen wie bisher, Supersatz-Sätze speichern dann nicht. Garmin-Abgleich und Verlauf unverändert.
- Nicht auf dem iPhone geprüft, nur `tsc` und `npm run build`.

## Karate-Grundschule (4.12., Entwurfs-PR, Konzept `docs/konzept-karate-grundschule.md`)
- Techniken in `lib/karate/grundschule.ts` (27, Gruppen Stände · Stöße · Abwehr · Tritte · Bewegung; Posen als Gelenkpunkte, Phase 2 = Mittelwert, Kennung `gs.<name>`), Figur `components/training/karate/TechnikFigur.tsx` im Stil der Übungsfiguren (zweiter Arm neu). Posen sind eine erste Version, Dodo prüft sie am Gerät; Korrektur = Zahlen in `TECHNIKEN`.
- Seiten `/training/karate/grundschule` (Liste, Blatt mit Phasen, Stufe, Notiz, „Heute geübt“) und `/training/karate/ueben` (4 Techniken, Rechts/Links zählen, Pause 45 s, „Was saß heute?“). Karte `GrundschuleKarte` auf Training › Karate. Stufe in `karate_progress` (Kennung `gs.…`), Wiederholungen in neuer Tabelle `karate_uebung`, Notizen in `settings.karate.notizen`. Ohne Migration gehen Ansehen und Stufen, Zählen speichert dann nicht.
- Üben zählt nicht in Belastung oder Trainingstage, erzeugt keine Aktivität (keine Doppelung mit Garmin). Offen: Verknüpfung der Prüfungs-Kihon-Zeilen mit den Techniken, Coach-Anbindung, Verlauf der Übungstage.
- Nicht auf dem iPhone geprüft, nur `tsc`, `npm run build`, Figuren als Bild geprüft.
## Krafttraining loggen (4.12., Entwurfs-PR, Konzept `docs/konzept-krafttraining-log.md`)
- Neue Seite `/training/kraft` (`components/training/KraftView.tsx`): Einheit starten, laufende Einheit (`kraft/LiveEinheit.tsx`: eine Übung im Fokus, Sätze kg/Wdh., Haken, Tastenblock `kraft/Tastenblock.tsx`, Pausentimer als Endzeit mit Ton, Wake Lock, Vorschlag mit „Warum?“), Abschluss mit Anstrengung 1–10 und Notiz. Einstieg: Karte „Krafttraining loggen“ auf Training und auf der Kettlebell-Seite.
- Verknüpfung mit Garmin in `lib/kraft.ts` (`garminKandidaten`, `abgleich`, Toleranz 15 min, Überlappung mindestens 50 %), ausgeführt beim Beenden und erneut beim Öffnen für Logs der letzten 3 Tage ohne Treffer. Manuell: „Garmin“-Blatt (trennen, bestätigen, andere Aktivität wählen). Auf der Garmin-Einheit zeigt `KraftZuEinheit` das Log.
- **Keine doppelte Zählung**: Das Log fließt nirgends in Belastung, Intensität oder Trainingstage; nur die Garmin-Aktivität zählt wie bisher. Ohne Garmin-Treffer zählt das Log nicht (vorläufige Belastung aus Dauer × Anstrengung ist noch offen).
- Daten (Migration `20261208090000_krafttraining_log`, nur neue Tabellen): `workouts`, `workout_sets`, `workout_templates`, `exercises`; im Backup eingetragen. Die Migration schrieb ausdrücklich auf Wunsch der Nutzerin diese Sitzung, nicht die Daten-Rolle.
- Übungs-Piktogramme: `components/training/kraft/UebungsBild.tsx`, selbst gezeichnete Figuren im Stil der Körperkarte (Verlauf `--figur-*`, Haar, Schimmer; Gelenkpunkte, zwei Positionen, Muskelgruppen als helle Flecken) für Goblet Squat, Swing, Liegestütz, Clean & Press, Rumänisches Kreuzheben, Ausfallschritt, Türkischer Aufstieg. Tipp auf das Bild neben dem Übungsnamen öffnet das Blatt (Live-Einheit und Kettlebell-Plan). Neue Übung = neuer Eintrag in `FIGUREN` und `ALIAS`.
- Import per Screenshot (`/training/kraft/import`, `lib/kraftImport.ts`, `components/training/KraftImport.tsx`): Bilder auf 1400 px verkleinert, Funktion `coach` neuer Modus `plan_bild` (nur Bilder und feste Anweisung an die API, nicht gespeichert, nicht im Tageslimit), Antwort wird geprüft (`pruefeImport`), Prüfen und Korrigieren, dann Vorlagen in `workout_templates`; Start einer Einheit aus Vorlage. Funktion muss nach dem Merge hochgeladen werden (Lauf „Supabase-Funktionen hochladen“), `deno check` fehlt hier.
- Übungsbibliothek (4.12., Startliste von Dodo geprüft): `lib/uebungenKatalog.ts` mit 200 Startübungen (je 50 Körpergewicht, Kurzhantel, Langhantel, Kettlebell; Muskelgruppen als Kürzel, `bild` nur für die 7 gezeichneten Figuren, übrige allgemeine Silhouette mit Muskelmarkierung), `lib/uebungen.ts` (Startauswahl + Tabelle `exercises` zusammengeführt, Favorit, ausgeblendet, Notiz, eigene Übungen), Seite `/training/uebungen` (`UebungenView.tsx`: Suche, Filter Gerät und Muskel, Favoriten, Blatt, Eigene anlegen/bearbeiten/löschen). Die Einheit wählt Übungen aus der Bibliothek (Favoriten zuerst, Suche). Neue Startübung = Zeile in `LISTEN`. Offen: Fotos (braucht Speicher in Supabase), weitere Figuren (Kürzel in `BILD_KUERZEL`, Posen in `UebungsBild.tsx`), Kurz-/Langhantel-Figuren zeigen kein Gewicht in der Hand.
- Offen: Bibliothek mit Aliasen in der Oberfläche. Nicht auf dem iPhone geprüft (nur `tsc`, `npm run build`): Tastenblock, Ton, Wake Lock.

Zuletzt aktualisiert: 2026-12-03 · Sitzung: https://claude.ai/code/session_017zWr1V3fV7iiYF1qPeUazU
## Einstellungen aufgeräumt (4.12., PR)
- Hauptseite `components/SettingsView.tsx` ist eine Liste mit Wert je Zeile, gelber Block oben nur bei Garmin-Warnung. Neue Unterseiten `profil`, `wasser`, `coach`, `mitteilungen`, `garmin` unter `app/einstellungen/`. Garmin vereint Status (`lib/garminCheck.ts`), Uhr-Schlüssel und eingeklappte Hilfe; `/uhr`, `/einstellungen/check`, `/einstellungen/anleitungen` leiten dorthin um (`next.config.ts`). Nutzung steht unter Export & Backup.
- Nicht auf dem iPhone geprüft, nur `tsc` und `npm run build`. Konzept: Projektordner `einstellungen-aufgeraeumt/`.

## Regentropfen auf Glas (4.12., Entwurfs-PR)
- `components/RegenTropfen.tsx`: Canvas im Wetter-Hintergrund nur bei Regen (ersetzt die Regenstriche). Tropfen perlen an, 8 laufen langsam herunter mit sehr feiner Spur, nach ca. 9 s Stillstand, bei „Bewegung reduzieren“ sofort Endzustand. Vorlage: `regentropfen/mockup.png` (Variante B, Spuren dezenter).
- Nicht auf dem iPhone geprüft, nur `tsc` und `npm run build`. Leistung und Safari offen.

## Wetter-Hintergrund realistisch (3.12., Entwurfs-PR, Vorbild iPhone-Wetter)
- Zwei Wolkenschichten aus vorab erzeugten Texturen (`public/wetter/*.webp`, zusammen etwa 570 KB, erzeugt mit `node scripts/wetter-texturen.mjs`), sehr langsam verschoben (Zug 56 und 80 s). Himmelsverlauf je Wetter und Tag/Nacht über Variablen `--h0..2`, dazu Regen, Schnee, Sterne, Mond, Sonne und Blitz-Aufleuchten in CSS. Nachts nur für klar und wolkig eigene Texturen, die übrigen werden abgedunkelt.
- `WetterHintergrund.tsx` rendert die Schichten, `PageHead` und `DayHead` unverändert. Bei „Bewegung reduzieren“ steht alles still. Nicht auf dem iPhone geprüft, nur Vorschau im Browser (`wetter-hintergrund/app-vorschau.png`).

## Medikamente in Einstellungen (3.12., Entwurfs-PR)
- Neue Seite `/einstellungen/medikamente` (`components/settings/MedsView.tsx`): Liste nach Art, Hinzufügen, Ändern (`components/medikamente/MedSheet.tsx`: Zeit-Chips, Wochentage), Pausieren (`PauseSheet`: 1/2 Wochen, Datum, offen), Löschen nur bei pausierten. Gesundheit › Medikamente zeigt nur noch Hinweise und verweist auf die Einstellungen.
- Migration `20261207090000_medikamente_pause_wochentage` (`weekdays`, `paused_until`). `lib/health.ts`: `isPaused`, `takenOn`, `notPaused`; `groupsFor(meds, intakes, day)` beachtet beides.
- Offen: Push-Erinnerung für Mittel gibt es weiterhin nicht.

## Wetter mit Gerätestandort (3.12., Entwurfs-PR)
- `lib/wetter.ts`: Standort per `navigator.geolocation` (auf 0,01° gerundet, 30 Minuten gemerkt, nur in `localStorage`, nie in Supabase), Ortsname über BigDataCloud (ohne Schlüssel), Wetter über Open-Meteo. Abgelehnt, Zeitüberschreitung (8 s) oder nicht verfügbar: Nürnberg. Die Zeile unter dem Datum zeigt den Ortsnamen.
- Nicht auf dem iPhone mit echtem Standort geprüft (`tsc`, `npm run build`).

## Wetter-Hintergrund auf Heute (3.12., Entwurfs-PR)
- `lib/wetter.ts` (`useWetter`): Open-Meteo ohne Schlüssel, fest Nürnberg, Temperatur, Wettercode und Tag/Nacht. Zwischenspeicher im Speicher und in `localStorage` (30 Minuten), der Hintergrund blendet weich ein, kein Flackern. Es gehen nur Koordinaten raus.
- `DayHead`: `.wetter-bg` (drei weiche, langsam ziehende Flächen, nach unten ausgeblendet, Farben als Variablen `--wetter-*`) und die Zeile „Nürnberg · Wetter · Grad“ nur am heutigen Tag. Arten: klar, wolkig, bedeckt, Nebel, Regen, Schnee, Gewitter, dazu Nacht. „Bewegung reduzieren“ stoppt das Ziehen.
- Offen: Ort wählbar (Einstellungen), Standort per Gerät. Nicht im Browser mit echten Daten gesehen, nur Vorschau-Mockup (`wetter-hintergrund/mockup.png`).

## Detailseiten im neuen UI, Teil 3: Verlauf und Tagesblatt (3.12., Entwurfs-PR)
- Verlauf (Übersicht): `DetailTitel` statt Zurück-Link und `PageHead`, Gruppenwahl als `ChipWahl` statt `.segmented`, Bedienhinweis unter der Auswahl entfernt (nur noch die Zeile Gruppe · Zeitraum).
- Tagesblatt: „Besonderes“ als Chips statt Zeilen. Kacheln „Auf einen Blick“ und Training unverändert.
- Nicht im Browser geprüft (`tsc`, `npm run build`).

## Detailseiten im neuen UI, Teil 2 (3.12., Entwurfs-PR)
- Messwert-Seiten (`/wert/hrv`, `/wert/ruhepuls` …): `DetailTitel` und `MesswertKopf` (Mini-Rosette mit letztem Wert, Einordnung zum Bereich, ein Blatt je Tag der letzten 28 Tage), darunter wie bisher Zeitraum und Karten, ohne Ansichts-Auswahl.
- Gewohnheiten (`HabitDetail`): `DetailTitel` und Mini-Rosette (Zahl = Mal im Monat, helles Blatt = Tag mit Gewohnheit der letzten 28 Tage), Karten darunter unverändert.
- Nicht im Browser geprüft (`tsc`, `npm run build`). Noch offen: Seite „Verlauf“ (Übersicht) und die Seiten Tag, Tagesblatt.


## Periode direkt loggen (Entwurf, Zweig claude/project-thread-w39ay0)
- Zyklus-Seite: Ist die Periode fällig oder überfällig und heute noch keine Blutung eingetragen, zeigt „Nächste Periode“ darunter `PeriodStartQuick` (Tag Heute/Gestern/Anderer Tag, Stärke, „Periode hat begonnen“). Speichert über `speichereBlutung` (aus `PeriodBackfill`, gleiche Tabelle `diary_entries`, keine Migration). Zweitlink öffnet „Vergangene Perioden nachtragen“. Absprung der Zeile: fällig → Eingabe direkt darunter; Periode läuft (Blutung heute) → Tagebuch; sonst → Kalender mit Vorhersage.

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
## Heute: Kopfzeile nach oben, Gewicht raus
Datum, Tageswechsel und Einstellungen (Drei-Punkte-Symbol) stehen ganz oben über der Rosette; „Gewicht eintragen“ von Heute entfernt (Gewicht bleibt unter Gesundheit › Körper).

## Neues UI überall, Teil 4: Einstellungen, Kalender, Periode
- `ChipWahl` statt eigener Pill-Gruppen: Fragen pro Tag (Einstellungen), Stärke der Periode (Nachtragen und Kalender), Krankheit und Gewohnheit im Kalender-Zeitraum.
- Bewusst geblieben: native Auswahllisten für Uhrzeiten und CSV-Bereich (viele Einträge, iOS-Auswahl passt), `.segmented` für Umschalter und Reiter, `.pill`-Marken im Coach (Vorschläge, „Neu“, „Verstanden“) als Aktionen und Labels, `btn-soft` für „Abbrechen“.

## Neues UI überall, Teil 3: Training-Unterseiten
- Bouldern (Schwierigkeit, Ergebnis), Karate (Bereich für neue Punkte), Kettlebell (Leichter/Wie geplant) und Auswertung (Sportart) nutzen `ChipWahl` statt eigener Pill-Gruppen.
- Noch alt: Umschalter mit `.segmented` (Belastung, Ziel, Karate-Filter), Sportart-Zuordnung in `UnitDetail`, `.list-line` als reine Anzeigezeilen, `btn-soft` in `PlanView`.

## Ringe in der Rosette (Heute)
- `components/heute/ringItems.ts`: Werte aller Ringe (aus `RingRow` herausgelöst, gemeinsam genutzt). `Rosette` bekommt `ringe` (Energie, Schlaf, Belastung, Intensität, Stress; Readiness steht als Zahl in der Mitte, Zyklus ist die Rosette selbst) und zeichnet sie als dünne Kreise (3 px, Abstand 6) zwischen Kern und Blättern. Blattfuß `R0` und Zeichnung wachsen mit der Ringzahl, ohne Ringe (Zyklus-Seite) bleibt die Rosette wie vorher. Blätter sind kürzer (max. 52 statt 62).
- Unter der Rosette eine Zeile je Ring mit Punkt in der Ringfarbe, Name und Zahl, Tipp öffnet die Detailseite.
- `HeuteView` zeigt `RingRow` (Rondell) nur noch, wenn keine Rosette da ist (kein Zyklus oder kein Zyklustag). Der Zielkorridor der Belastung steht nicht mehr im Kreis, nur auf der Detailseite.

## Neues UI überall, Teil 2: Gesundheit
- Krank: „Wie stark?“ als `SegmentWahl` (leicht bis sehr stark), Ja/Nein, „Schon vorbei?“ und „Ende“ als `ChipWahl` (44 px), frühere Krankheiten als `ErfassenGruppe` mit `ErfassenZeile` statt aufklappbarer Liste.
- Verletzt: Stelle, Art, Wobei und Ende als `ChipWahl`, frühere Verletzungen als `ErfassenGruppe`.
- Medikamente (Art, Wann) und Körper (Messwert, Zeitraum) auf `ChipWahl`.
- Noch alt: reine Anzeigezeilen mit `.list-line` (Medikamentenliste, Waden, Gewichtsverlauf, Fitnessalter), Reiter als `.segmented-tabs`.

## Getränke-Tab und Gewicht neu (30.11., Wunsch der Nutzerin nach WaterMinder, Mockup freigegeben, PR #206)
- Getränke: Tab `/getraenke` (`components/getraenke/`): Glas füllt sich (`DrinkGlass`), Schnelltasten Glas 250 ml, Flasche 500 ml, Kaffee 200 ml, „Mehr“ (`DrinkQuick`: ein Tipp trägt ein mit Rückgängig, langes Drücken öffnet das Blatt für Getränk und Menge), Wochenleiste, Serie ab 2 Tagen, Verlauf mit Löschen und Rückgängig. Karte `HeuteDrinkCard` oben auf Heute (nur heute) mit Link „Gewicht eintragen“. Zahl am Reiter = Flüssigkeit heute (`useDrinkBadge`). Leiste unten hat 6 Plätze. Neue Farbe `--water` `#8fb8d8`.
- `lib/useDrinks.ts` gemeinsamer Hook (auch im Tagebuch `DrinkSection`), Ziel nach Training wie bisher.
- Gewicht (`BodySection`): Eintragen im Blatt mit großem Wert, ± 0,1 und Zahlenfeld, Tag über „anderer Tag“, danach „x kg weniger/mehr als zuletzt“; Trend als Pfeil ohne Wertung; Schnitt über 7 Tage mit Einzelpunkten; 4 Wochen · 3 Monate · 1 Jahr; freundlicher Leerzustand. `?eintragen=gewicht` öffnet das Blatt. Keine Migration. Geprüft: `tsc`, `npm run build`. Nicht im Browser.
- Offen: Standardgrößen in Einstellungen, Wischen zum Löschen (jetzt ×-Knopf), Zielgewicht, Apple-Health-Import, Morgenerinnerung für Gewicht, schwebender Plus-Knopf (kollidiert mit Coach-Knopf).

Zuletzt aktualisiert: 2026-11-30 · Sitzung: https://claude.ai/code/session_017zWr1WikVp35JDLSBfpPWt

## Neues UI überall, Teil 1: Zyklus (2.12., Entwurfs-PR, Wunsch der Nutzerin)
- Reihenfolge der Umstellung: 1 Zyklus, 2 Gesundheit, 3 Training-Unterseiten, 4 Einstellungen, Kalender, Verlauf, Wert-Seiten.
- Zyklus: Rosette (`Rosette`, Link „Jahresring“) ersetzt Phasenring und Phasen-Symbole; die große Überschrift „Zyklustag | Phase“ ist durch eine Zeile „Nächste Periode“ (`ErfassenZeile`) ersetzt, die Phasenkarte hat ein Kennzeichen „Du bist hier“, die Messwert-Auswahl nutzt `ChipWahl`. Der Link-Block „Jahresring“ unten entfällt (steht im Kopf der Rosette).
- Toter Code: CSS `.cycle-title*`, `.phase-card*`, `.ring-hero` und `CycleRing` (Datei bleibt für `arcs4`/`phase4Of`) können später raus.

## Heute ohne Gruß, Rosette zuerst (2.12., Entwurfs-PR, Wunsch der Nutzerin)
- `DayHead`: Der Gruß ist nur noch für Screenreader (`sr-only`). Mit Rosette steht sie als erste Karte, darunter der Kopf mit Datum ‹ ›, Zahnrad und Sync-Punkt (`unten`, ohne Farbverlauf); ohne Zyklusdaten steht der Kopf wie bisher oben.
- CLAUDE.md, Absatz Heute, angepasst.

## Rosette ganz oben auf Heute (2.12., Entwurfs-PR, Wunsch der Nutzerin)
- `HeuteView`: Karte „Dein Rhythmus“ steht jetzt direkt unter dem Kopf (Gruß und Datum) und den Hinweisen, vor Getränken, Hinweiskarte und Ringen. Ohne Zyklusdaten oder mit ausgeschaltetem Zyklus fällt sie weg, dann beginnt Heute wie vorher.
- Dazu in `Rosette.tsx`: feine Umrisse der zwei Zyklen davor als Linie an den Blattspitzen (offener Punkt aus Paket D). Nur mit künstlichen Daten angesehen.

## Pillen-Varianten zusammengeführt (2.12., Entwurfs-PR)
- Auswahl: eine Familie `.pill` (44 px, Kachelgrund `--card-2`, gewählt hell `--primary`, Warn-Ton `.pill-warn`), `ChipWahl` nutzt sie; `.chip-w*` und die tote `.pill.chip` sind weg, `.pill-sm` (36 px) und `.pill-box` bleiben als Formen. Alle 72 Stellen mit `.pill` sehen jetzt gleich aus (kein Rand mehr, höher, 15 px).
- Kennzeichen (nicht antippbar): eine Familie `.chip` mit Farben `chip-ok/warn/muted/cycle/training`; `.chip-sm` ist entfallen.
- Ungeprüft am Bildschirm: Tagebuch, Gesundheit, Zyklus (nur Plan und Training angesehen). Nächster Schritt: nach Prüfung; Rest nur Feinschliff.

## Jahresring-Poster (2.12., Entwurfs-PR)
- Seite `/zyklus/jahresring` (`components/zyklus/Jahresring.tsx`, `lib/jahresring.ts`), Einstieg als Zeile unten auf Zyklus. Ein Ring je Zyklus (älterster innen, bis 13), Zyklus = voller Kreis, Tag 1 oben, Helligkeit = Readiness (`computeTarget` + `readinessFrom` je Tag), rosa Punkte an Blutungstagen, kommende Tage als Mulde. Überschrift nennt den Zyklustag mit dem besten Schnitt (ab 3 Zyklen).
- „Als Bild teilen“: SVG mit festen Farben auf Canvas (1080 × 1350), Teilen-Blatt oder Download. Daten: `loadInsightData(430)`. Keine Migration, keine Funktion.
- Ungeprüft: echte Daten (Test mit künstlichen Zyklen), Teilen auf dem iPhone. Nächster Schritt: Uhr-Fassung (`watchface/`, Rolle Daten) nach Freigabe. Wartet auf: Merge von Dodo.

## Einträge schlanker, Paket F Rest angleichen (2.12., Entwurfs-PR)
- Textzeichen › ‹ ✕ ✓ in 30 Dateien durch `Icon` (weiter, zurueck, schliessen, haken) ersetzt; Rest nur noch Karate-Markierungen (`MARK`) und Texte in Row-Notizen.
- Tagebuch: neue Gruppe „Gesundheit“ mit Zeilen Medikamente (`DayIntakes`, Blatt mit Liste und Bedarfs-Zählern), Wadenzucken und Krämpfe (`MuscleSection`, Blatt, Einträge als eigene Blätter), Krank oder verletzt (`KrankRow`, öffnet Gesundheit › Krank & verletzt). Hitzewallungen jetzt Zeile in der Gruppe Körper (`FlashCounter`, Blatt mit − und +).
- Skala: `globals.css` nutzt für Schrift jetzt nur `--fs-group/small/call/body/head/title/display` (305 Stellen; 12–13,5 → 13, 14–15 → 15, 16–17 → 16, 18–22 → 20, 24–34 → 28, 40–46 → 44) und für Radien `--radius-control/tile/card/pill` (kleine Radien ≤ 8 px an Balken bleiben). Große Zahlen 52/56 px bleiben.
- Keine Migration, keine Funktion. Noch offen: Pillen-Varianten (`.pill`, `.chip`) zusammenführen, Uhr-Fassung, Jahresring-Poster (eigene Pakete).
- Nächster Schritt: nach Prüfung Rest-Skalierung von Größen und Radien. Wartet auf: Merge von Dodo.

## Einträge schlanker, Paket E Coach-Trainingsplan (2.12., Entwurfs-PR)
- Seite `/training/plan` (`components/training/PlanView.tsx`), Einstieg als Zeile auf Training › Übersicht. Fünf Fragen (Ziel, Tage, Dauer, Favoriten, Einschränkungen) plus Länge 4/8/12 Wochen.
- `lib/trainingsplan.ts`: ruft `coach` mit `mode: "plan"` auf (Coach-Kontext mit Zyklus, Schlaf, Erholung, Symptomen, Verletzungen), prüft die JSON-Antwort (nur Katalog-Sportarten, gültige Tage, 10–180 Min, Wochenzahl). Plan liegt in `settings.data.trainingPlan`, keine Migration.
- Vorschlag erst nach „Annehmen“ gespeichert; „Warum?“ je Einheit; „Änderung wünschen“ ruft den Coach mit Wunsch und altem Plan; „In den Kalender übernehmen“ legt `planned_sessions` an (vorhandene bleiben). Krankheit/Verletzung: `healthEffect` zeigt Pause je Einheit.
- Coach-Funktion: `PLAN_SYSTEM`, Modus plan zählt nicht zum Tageslimit, ohne Verlauf. Deploy erst nach Merge (Lauf „Supabase-Funktionen hochladen“).
- Nächster Schritt: Paket F nach Prüfung. Wartet auf: Merge von Dodo.

## Einträge schlanker, Paket D Rosette und ＋-Halbmond (2.12., Entwurfs-PR)
- `components/PlusFaecher.tsx` ersetzt in der iPhone-Leiste Tagebuch und Getränke: Heute · Training · ＋ · Zyklus · Gesundheit. Fächer mit bis zu 5 Schnellaktionen (`lib/schnellaktionen.ts`, gespeichert in `settings.data.quickActions`, Auswahl unter Einstellungen › Schnellaktionen) und „Alles erfassen“ (/tagebuch). Wasser trägt ein Glas direkt ein (Rückgängig 5 s), die anderen öffnen das Blatt im Tagebuch über `?blatt=…` bzw. das Ereignis in `lib/useBlatt.ts`. Seitenleiste am Computer unverändert (Tagebuch und Getränke bleiben dort).
- `components/heute/Rosette.tsx` („Dein Rhythmus“) auf Heute unter dem Satz zum Tag, nur mit Zyklus und bekanntem Zyklustag: ein Blatt je Zyklustag (Readiness über `computeTarget` und `readinessFrom`), Marken für Eisprung, Symptomtage, Bestwert, Blutung. Atem- und Pulsbewegung, bei „Bewegung reduzieren“ still. Die fünf Ringe bleiben vorerst, Ersatz durch Rosette und Pegel ist ein eigener Schritt. Umrisse früherer Zyklen noch offen.
- Keine Migration. Geprüft: `tsc`, `npm run build`, Bildschirmfotos auf 390 px mit Testdaten. Nicht auf dem Gerät.

## Einträge schlanker, Paket C Getränke, Training, Gewicht (2.12., Entwurfs-PR)
- `DrinkSection` als Zeile mit Kachel-Blatt (Rückgängig 5 s), `WeightRow` (Schritt-Wähler, body_measurements), `TrainingRow` (Favoriten, Dauer, Anstrengung, Katalog `lib/sportKatalog.ts` mit ca. 63 Sportarten, Stern speichert `settings.data.favSports`). Alles in der Tagebuch-Gruppe „Körper“ bzw. „Tag“.
- Eigene Sportnamen: Spalte `planned_sessions.sport_label` fehlt noch (Migration `20261206090000` im PR, läuft nach dem Merge). Ohne Spalte fällt der Insert ohne Namen zurück, die Einheit steht als „Sonstiges“. Katalogsportarten außerhalb der fünf Bereiche zählen als „sonstiges“.
- `StufenRegler`-Nachfolger und Rest siehe Paket B. Noch alt: Hitzewallungen, Einnahmen, Muskelkrämpfe, Tagesblatt-Training (`TagTraining`). Nächster Schritt: Paket D (Rosette und ＋-Halbmond) nach Prüfung.

## Einträge schlanker, Paket B Check-in und Tagebuch (2.12., Entwurfs-PR)
- Bauplan: A Fundament (gemergt #209) · B Check-in und Tagebuch · C Getränke, Training (Katalog ca. 60 Sportarten, Sterne), Gewicht · D Rosette und ＋-Halbmond · E Coach-Trainingsplan (vermutlich Migration) · F Rest angleichen. Strikt nacheinander, je ein PR.
- B: `CheckinCard` als Zeile „Morgens“ mit Blatt und `SegmentWahl` (speichert jede Antwort sofort), `AbschlussCard` ebenfalls Segmente, `StufenRegler` samt CSS entfernt. `TagebuchView`: Gruppen „Körper“ (Blutung, Symptome, Anzeichen) und „Tag“ (Gewohnheiten) als Zeilen, Blätter in `components/tagebuch/EintragBlaetter.tsx`. Hitzewallungen, Getränke, Einnahmen, Muskeln bleiben bis Paket C/F alte Karten.
- Geprüft: `tsc`, `npm run build`, Bildschirmfotos auf 390 px ohne Daten. Nicht mit Konto und nicht auf dem Gerät.

## Einträge schlanker, Paket A Fundament (2.12., Wunsch der Nutzerin, freigegeben, Pakete strikt nacheinander)
- Konzept: `docs/konzept-eintraege-schlanker.md`. Paket A ist rein additiv: Skala in `app/globals.css` (`--fs-*`, `--sp-*`, `--shadow-*`, `--dur-*`), `components/ui/Icon`, `Erfassen` (Gruppe, Zeile), `SegmentWahl`, `ChipWahl`, `Schrittwahl`, Ansicht `/bausteine` (Beispieldaten). Keine bestehende Seite geändert.
- Nächster Schritt: Paket B (Check-in auf Segmente, Tagebuch als Zeilen) erst nach Prüfung von Paket A durch die Nutzerin.
- Offen in Paket D: `--radius-control` (12) und alte Schriftgrößen, Pillen-Varianten, Textzeichen (› ✓ ×) auf die Skala ziehen.

## Coach-Hinweise auf Heute und in Gesundheit (1.12., PR #208, Wunsch der Nutzerin)
- `lib/hinweise.ts` (laden, gelesen, „Verstanden“), `components/heute/HinweisKarte.tsx` (Karte unter dem Gruß, wichtigster offen, „+ n weitere“, getippter Hinweis zuerst), `components/gesundheit/HinweisUrsache.tsx` (oben in Überblick: Wert, üblich, Kurve, Empfehlung, Warnhinweis), Punkt am Gesundheit-Symbol (`lib/navBadges.ts`), Coach › Hinweise mit Reiter „Mitteilungen“. Keine Karte für Tagesstart und Getränke.
- 9.12.: Zähler offener Coach-Hinweise am schwebenden Coach-Knopf (`coach-fab-zahl` in `CoachButton`, Wunsch der Nutzerin nach Mockup `coach-hinweise-praesenter`: Karte A + Zähler aus B). Rest war schon da.
- Ohne die Tabelle (Migration) bleibt alles leer, nichts bricht. Geprüft: `tsc`, `npm run build`. Nicht im Browser.

## Einrichtung beim ersten Start (30.11., Wunsch der Nutzerin „Ja so umsetzen“)
- `components/SetupGate.tsx` (in `AuthGate`): 3 Schritte (Geburtsjahr, Bereiche, Wasserziel), jeweils „Später“, „Alles überspringen“. Kommt nur, wenn in `settings.data` weder `setupDone`, `birthYear`, `waterGoal` noch `features` stehen, also nie für das bestehende Konto (Geburtsjahr 1986 bleibt).
- Funktionen liegen jetzt zusätzlich im Konto (`settings.data.features`, `lib/prefs.ts` `persistFeatures`/`applyRemoteFeatures`), localStorage bleibt Kopie. Bestehende Konten übernehmen beim ersten Start die lokale Auswahl.
- Zyklus-Tab (`useTabs` in `TabBar`) nur mit Schalter „Zyklus“; Seite /zyklus zeigt sonst Hinweis mit Link. Schalter „Perimenopause“ heißt jetzt „Hitzewallungen“ und blendet sie in Tagebuch, Heute und Zyklus aus (Zyklus-Tab aus: Hitzewallungen bleiben im Tagebuch).
- Geburtsjahr nur noch in der Einrichtung und unter Einstellungen › Über dich; Fitness-Alter-Karte fragt nicht mehr, sie verweist dorthin.
- Geprüft: `tsc`, `npm run build`. Nicht im Browser. Kein Migration nötig. Nächster Schritt: Schritt 4 (Garmin, Mitteilungen) und Schnelltasten-Größen nach Getränke-Konzept. Kleines Risiko: `BodySection` speichert Einstellungen als Ganzes und kann `features` überschreiben, wenn es veraltet geladen war.

## Fitness halten und steigern (29.11., Wunsch der Nutzerin „Ja“)
- `lib/formAuswertung.ts`: `prognoseOhneTraining` (Fitness klingt mit 42 Tagen ab, gestrichelt 4 Wochen in `FitnessFormCard`), `wochenZiel` (Haltewert = 7 × Fitness in Garmin-Last bis Sonntag der Vorwoche, Ziel +5 % in 4 Wochen ≈ +10 % über dem Haltewert, Stand erreicht/auf Kurs/offen ohne Ampelfarben), `empfehlungen` (Pulszonen-Mangel, HRV/Ruhepuls, Schlaf der letzten 3 Nächte, Form). `WochenZielCard` in `FormKarten.tsx`. Keine Migration. Geprüft: `tsc`, `npm run build`, Rechenprobe. Nicht im Browser.

## Auswertungen nach HealthFit (29.11., Wunsch der Nutzerin „alle bauen“)
- `lib/formAuswertung.ts` und `components/training/FormKarten.tsx`, eingebunden in Training › Auswertung: Fitness und Form (gleitende Mittel 42 und 7 Tage der ruhigen Tagesbelastung, Form frisch/ausgeglichen/ermüdet nach Verhältnis 0,8 und 1,3), Pulszonen-Trend (26 Wochen), Nutzen je Einheit (Erholung, Basis, Tempo, Sprint nach Pulszonen), Jahresvergleich (Trainingslast je Monat, lädt 2 Jahre Aktivitäten). Keine Migration. Geprüft: `tsc`, `npm run build`. Nicht im Browser.
- Nutzen-Grenzen sind Startwerte: Sprint ab 15 % Zone 5, Tempo ab 40 % Zone 3–4, Erholung ab 90 % Zone 0–1 unter Last 40, Basis ab 60 % Zone 0–2.

## Cardio-Fokus mit Tagesdiagramm (29.11., Wunsch der Nutzerin nach Garmin-Belastungsfokus)
- `lib/cardioFokus.ts`: `OPTIMAL` (Startwerte locker 30–60 %, intensiv 20–50 %, anaerob 5–25 %), `fokusTage` verteilt die Tageslast nach Pulszonen auf die ruhige Skala (100 % = sehr intensiv). `CardioFokusCard`: gestrichelter optimaler Bereich je Balken, Säulen je Tag über 4 Wochen. Keine Migration. Geprüft: `tsc`, `npm run build`. Nicht im Browser.
- Näherung: Art nach Minuten je Pulszone, nicht nach Garmins Trainingseffekt (`te_aerobic/te_anaerobic` stehen bereit, Migration offen).

## Kaffee und Tee zählen zum Wasserziel (28.11.)
- `lib/drinks.ts` (`factorsFrom`, `fluidOf`): Tagebuch-Karte „Getränke“ zeigt die angerechnete Flüssigkeit, darunter „davon Wasser“. Prozentwerte unter Einstellungen (`WaterGoalRows`). Geprüft: `tsc`, `npm run build`.

## Getränke im Tagebuch (PR #198, 28.11., gemeinsam mit Daten)
- `components/tagebuch/DrinkSection.tsx` (Tagebuch, vor den Einnahmen): Wasserstand gegen das Tagesziel, Schnelleinträge, Liste mit Uhrzeit zum Löschen, optionale Uhrzeit. Ziel 2 L, an Trainingstagen 2,5 L; Einstellungen › Funktionen & Gewohnheiten (`WaterGoalRows`). `lib/drinks.ts`. Schalter „Trinkerinnerung“ in `PushRows`. `drink_log` in der Sicherung.
- Geprüft: `tsc`, `npm run build`. Nicht im Browser, Tabelle fehlt bis zur Migration (dann Fehlermeldung statt Liste).

## Koffein nach 14 Uhr (28.11., gemergt nach grünem Build)
Gewohnheit `koffein_nach_14` ersetzt `koffein`. Alter Schlüssel bleibt als „Koffein (früher)“ lesbar, ist in der Liste aus und zählt in Korridor und „Dein Monat“ nicht mehr (`LEGACY_HABIT_KEYS`). Keine Migration.

## Check-in mit 5 Stufen und Check-out am Abend (Wunsch der Nutzerin 27.11., Migration, wartet auf Merge)
- Migration `20261202090000_checkin_fuenf_stufen`: `checkins.energy/sleep/mood` 1–5 (alt 1/2/3 → 1/3/5, läuft nur einmal), neue Spalten `energy_evening`, `mood_evening`.
- `CHECKIN_LEVELS` hat 5 Wörter. Readiness-Faktor „Check-in“ (App `lib/insights.ts`, Uhr `watch/target.ts`): Grenzen 2,4 und 3,8 (vorher 1,7 / 2,4). „Gefühl gegen Messwert“: Energie ≤ 2, 3, ≥ 4.
- Schieberegler (`components/ui/StufenRegler.tsx`, Stil `.stufen-*` in `globals.css`) statt Pillen in Check-in und Check-out: 5 Stufen, Wort über dem Regler, ohne Antwort gedimmt mit „–“; als Antwort zählt Loslassen, Antippen oder Pfeiltaste.
- Check-out: in `AbschlussCard` (Tagebuch, heute ab 18 Uhr), Energie und Stimmung am Abend, speichert jede Antwort sofort.
- Stimmungs-Auswertung (`lib/stimmung.ts`): Tag = Schnitt aus Morgen und Abend, Gewohnheiten gegen den Morgen danach, Unterschied ab 0,5 Stufen (`MIN_DIFF`).
- Uhr-App bleibt bei 3 Stufen, die Funktion `watch` rechnet 1/2/3 auf 1/3/5 um (kein neues Upload-Paket nötig).
- Geprüft: `tsc`, `npm run build`. Nicht im Browser. Wartet auf: Merge durch die Nutzerin, danach Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen.

## Stimmung im Zyklus (Variante B, Freigabe der Nutzerin 27.11., ohne Migration)
- `lib/stimmung.ts`: Check-in-Stimmung (1–3) und Stimmungs-Symptome (Stimmungstief, Reizbarkeit, Unruhe, ab mittel) je Phase, 7-Tage-Schnitt, Gewohnheiten gegen die Stimmung am Folgetag je Phase. Mindestens `MIN_DAYS` = 5 Tage je Seite, Unterschied ab 0,3 Stufen.
- `components/zyklus/StimmungKarte.tsx`: Abschnitt „Stimmung“ auf Zyklus (Pille, standardmäßig an): Verlauf mit Phasenleiste, Schnitt je Phase, aufklappbar Gewohnheiten × Phase (Follikel, Luteal).
- `components/gesundheit/HabitDetail.tsx`: Karte „Stimmung je Phase“ je Gewohnheit.
- Geprüft: `tsc`, `npm run build`. Nicht im Browser angesehen, nicht mit echten Daten.
- Nächster Schritt: nach dem Merge mit echten Daten prüfen, ob 3 Stufen reichen (sonst 5 Stufen oder Abend-Eintrag, braucht Migration durch DA).

## Prüfaudit Stufe 3: Infektverdacht empfindlicher (27.11., Freigabe der Nutzerin „passe sie an“)
- Anlass: Auswertung mit echten Daten (75 Tage, Sicherung 27.11.). Der Infektverdacht griff an 0 Tagen, auch am 21.11., zwei Tage vor dem eingetragenen Infekt: Ruhepuls nur 3,5 über dem Üblichen, HRV 21 gegen Bereichsgrenze 32 (35 % darunter). Größte Ruhepuls-Abweichung in 68 Tagen war 5.
- `infectionSigns` (`lib/insights.ts`) und `infection` (`supabase/functions/watch/target.ts`): Ruhepuls ab +4 mit HRV unter oder Atem über dem Bereich (vorher +6), oder ab +3, wenn die HRV mindestens 20 % unter der Bereichsgrenze liegt (`INFECTION_RHR`, `INFECTION_RHR_HRV`, `INFECTION_HRV_DROP`).
- Wirkung an den echten Daten: 6 Tage statt 0 (1., 3., 4., 14., 20., 21.11.), der Verdacht vor dem Infekt am 23.11. wird gefunden (20. und 21.11.). Offen: ob 1.–4. und 14.11. sich schlecht anfühlten, es gibt nur einen eingetragenen Infekt zum Eichen.
- Belastung unverändert: 7 der „harten Tage“ stammen aus den ersten 14 Tagen der Daten (Rückfall ohne Verlauf), danach nur 8 Abzüge in 61 Tagen. Wartet auf Rückmeldung der Nutzerin, welche Tage falsch wirkten.
- Geprüft: `tsc`, `npm run build`, Syntax der Uhr-Funktion (Transpile), Auswertung mit echten Daten. Nicht im Browser angesehen.
- Wartet auf: Merge durch die Nutzerin (ändert die Funktion `watch`, danach Lauf „Supabase-Funktionen hochladen“ prüfen).

## Prüfaudit: offene Empfehlungen 8–19 und Uhr (PR #190, 26.11., Freigabe der Nutzerin, Hochladen freigegeben)
- Readiness (`lib/insights.ts`): Startwert 75 (`READINESS_START`), Bonus bei deutlich besseren Werten halbes Gewicht, Schlaf ab 85 +5 (Nr. 17). HRV als Mittel aus letzter Nacht und 7-Tage-Schnitt (`hrvBlend`), Gewicht 15 (Nr. 8). Body Battery halb: −8 / −4 / +2 (Nr. 9). `stressFactor`: Stress der letzten 3 Tage über dem Bereich −3, deutlich darüber −6 (Nr. 10). Zielfaktor-Stützpunkte 30/50/75/92, feste Stufen ab 82/62/42. Beispieldaten: gewöhnlicher Tag im Schnitt 75,4.
- Fünf Stufen (`lib/cycle.ts` `STAGES`, `STAGE_ORDER`): Erholen < 3, Behutsam < 5, Moderat < 6,5, Bereit < 8,5, Volle Kraft. Stufenleiste mit fünf Sage-Tönen (`--recovery-5`).
- Zyklus unsicher (Nr. 18): `CycleToday.uncertain`, wenn die letzten Zyklen um mehr als 7 Tage schwanken und kein Eisprung-Zeichen die Phase stützt. `estWord` zeigt dann „(unsicher)“ statt „(geschätzt)“ (Heute, Tagesblatt, Tagebuch).
- Muskeln in der Tagesbelastung (Nr. 16): `actLoad` in `lib/insights.ts`: Kraft-Einheit mit Anstrengung zählt mindestens Minuten × Anstrengung ÷ 10 × Sportgewicht × 2. Genutzt von `dayLoad` und `loadByDay`. Cardio-Belastung (`cardioPerDay`) bleibt reine Pulslast.
- Muskelpunkte (Nr. 13, `lib/belastungZeit.ts`): `exerciseFactor` (Ganzkörper/Beine 1,2, Oberkörper 1,0, kleine Übungen 0,5) für Kettlebell-Sätze, `climbPoints` nach Boulder-Grad (Versuch halb), das Höhere aus Minuten und Graden zählt. `BelastungZeitCard` und `coachContext` laden `exercise` und `climbs`.
- Cardio-Fokus (Nr. 12): `lib/cardioFokus.ts`, Karte `components/training/CardioFokusCard.tsx` unter Training › Auswertung › Woche. Garmin-Last je Einheit nach Pulszonen verteilt (0–2 locker, 3–4 intensiv, 5 anaerob), 4 Wochen. Mangel unter 30/20/5 %, Schwerpunkt über 60 %.
- Muster (Nr. 14, `lib/muster.ts`): `fisherP` und `bhAdjust`, Fund nur bis korrigiert 0,2, „deutlich“ unter 0,05. Gegen R geprüft.
- Trainingseffekt (Nr. 15): Migration `20261201090000_trainingseffekt` (`te_aerobic`, `te_anaerobic`), `garmin-sync` füllt aus `aerobicTrainingEffect`/`anaerobicTrainingEffect`, ohne Spalten wird ohne gespeichert. Kachel „Trainingseffekt“ auf der Einheit, nur wenn Werte da sind. Ungeprüft: ob die Aktivitätenliste die Felder liefert.
- Intensität (Nr. 19): Unter dem Ring „davon Garmin x min“ (`garminWeekIntensity`).
- Uhr (`supabase/functions/watch/target.ts`, `schlaf.ts`, `today.ts`): gleiche Rechnung wie die App, Stand dieses PRs und #189. Neue Faktoren LAST, STRESS, INFEKT; `score` ist `null` ohne HRV, Ruhepuls und Schlaf. Tagesstart (`push/nachrichten.ts`) zeigt die Readiness jetzt als 0–10 mit Komma wie die App, Texte für die neuen Faktoren. An zehn Beispieltagen rechnen App und Uhr gleich.
- Geprüft: `tsc`, `npm run build`, Funktionsdateien mit `tsc` (kein Deno in der Sitzung). Nicht im Browser und nicht auf der Uhr angesehen.
- Wartet auf: Merge durch die Nutzerin (Migration), danach Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen. Stufe 3 des Audits (echte Daten) wartet auf den Export.

## Prüfaudit Bewertungslogik umgesetzt (PR #189, 26.11., Freigabe der Nutzerin)
- Anlass: Nacht über 8 Stunden hieß „knapp“. Ursache: Bewertet wurde gegen den Bedarf mit Zuschlägen (Median 30 Nächte + Schlafschuld + Belastung). Eine gewöhnliche Nacht lag damit fast immer unter 100 %.
- `lib/today.ts` `sleepNeed`: Grundbedarf mindestens 7 h (`MIN_NEED_H`), neues Feld `gradeH` = Grundbedarf, höchstens 8 h (`GRADE_MAX_H`), ohne Zuschläge. `sleepAchieved.ratio` misst jetzt an `gradeH`. Die Zuschläge bleiben im Bedarf für die kommende Nacht. `baseRaised` für den Satz auf der Schlafseite. `SleepCard` zählt Nächte unter `gradeH`, `DaySentence` nennt `gradeH` als Bedarf.
- `lib/schlaf.ts` `sleepSentence`: „Genug“ ab 95 %, „Knapp genug“ ab 85 %.
- `lib/insights.ts` `computeTarget` (Empfehlungen 1–7 des Audits):
  1. Faktor „Belastung gestern“ (`recentLoadFactor`): Maßstab ist ein üblicher Trainingstag (oberes Viertel der letzten 28 Tage, mindestens `MID_DAY_PCT`). Gestern ab 1,3× −5, ab 1,6× −10, zwei Trainingstage in Folge −5. Unter 14 Tagen: harter Tag −5.
  2. Zyklusabzug −5 entfällt, wenn die HRV schon am Bereich der Phase gemessen wird.
  3. `infectionSigns`: Ruhepuls ≥ Median der Phase (sonst 30 Tage) + 6 und dazu HRV unter dem Bereich oder Atemfrequenz über dem Bereich. Ersetzt `infectionFor` in `lib/cycle.ts`.
  4. Bei Infektverdacht Faktor −15, Ziel 10–25 %, Stufe „Erholen“ (`readinessFrom`). Bei Pause ebenfalls „Erholen“.
  5. `Target.missing`: ohne HRV, Ruhepuls und Schlaf zeigen Ring, Detailseite, Tagesblatt und Satz „–“ und „Daten fehlen“.
  6. `sleepEffect`: unter 55 Punkten gleitend bis −15 (bei 40).
  7. `readinessFactor` gleitend: 35 → 0,5 · 55 → 0,75 · 80 → 1,0 · 95 → 1,15.
- Geprüft: `tsc`, `npm run build`, zehn Beispieltage mit 120 Tagen Beispieldaten (Skript nicht im Repo). Nicht im Browser angesehen.
- Uhr angeglichen in PR #190.
- Nr. 8–19 umgesetzt in PR #190.

## Intensität: Belastung und Krafttage (PR #185, 25.11., Freigabe der Nutzerin)
- Anlass: Bouldern bringt kaum Intensitätsminuten (Garmin zählt gleich wenig), aber deutlich Belastung.
- `/heute/intensitaet` (`IntensityDetail` in `HeuteDetail.tsx`): neue Karte „Belastung aus Training“ (Satz „Heute 58 aus Bouldern, diese Woche 210.“, Säulen je Tag, nur Training wie Garmin, `loadByDay(data.acts)`), Karte „Kraft · Empfehlung der WHO“ (Tage mit Kettlebell, Bouldern, Karate nach `sportOf`, Ziel `WHO_STRENGTH_DAYS = 2` in `lib/trainingLoad.ts`, Liste der Tage).
- Geprüft: `tsc`, `npm run build`. Nicht im Browser angesehen (Login nötig). Nächster Schritt: Nutzerin schaut auf dem iPhone.

## Tagesabschluss am Abend (PR #180, 25.11., Freigabe der Nutzerin)
- `components/tagebuch/AbschlussCard.tsx`: Satz Belastung gegen Ziel, Kacheln Schlafbedarf und Ins Bett bis, „Ein Wort zum Tag“ in `diary_entries.note` (max. 40 Zeichen, speichert von selbst). Im Tagebuch oben, heute ab 18 Uhr oder mit `?abschluss=1` (scrollt hin).
- Einstellungen › Mitteilungen: Schalter Tagesabschluss mit Uhrzeit 19:30–22:30.
- PR #180 gemergt 25.11.

## Tagesstart und Mitteilung nach dem Training (PR #179, 25.11., Freigabe der Nutzerin)
- `components/settings/PushRows.tsx`: Schalter Mitteilungen (Gerät), Tagesstart (`checkin_reminder`) mit Uhrzeit, Nach dem Training (`training_push`), Werte in Mitteilungen zeigen (`show_values`). `lib/push.ts` lädt `*`.
- `lib/abschnitte.ts` reicht nur noch `supabase/functions/_shared/abschnitte.ts` weiter.
- PR #179 gemergt 25.11.

## Abschnitte aus dem Puls (PR #176, 25.11., Freigabe der Nutzerin)
- `lib/abschnitte.ts`: `detect` (Spitzen nach Prominenz in Anteil der Pulsreserve, Mindestpause je Sportart, Glättung 15 s), `learnScale` (Faktor 0,6–2,0 aus bis zu 20 bestätigten Einheiten derselben Sportart, ab 2), Regeln `SEGMENT_RULES` für Klettern, Kettlebell, Karate, Ausdauer.
- `components/training/AbschnitteCard.tsx` in der Einheit nach der Anstrengung: Kurve mit nummerierten Spitzen, Kacheln, − / + und „Stimmt“ schreibt `segment_count`. Vorschlag in dieser Reihenfolge: bestätigt, Kettlebell-Erfassung (`kb_sets` des Tages), Garmins Satzerkennung, Puls.
- `unitPulse` in `lib/trainingInsights.ts` (Ruhe- und Maximalpuls des Tages), `coachUnitLine` nennt die bestätigte Zahl, sobald `segment_count` in den Aktivitäten geladen wird (`lib/insightData.ts` lädt `segment_count` und `rpe`, PR #177 gemergt 25.11.).
- Test an künstlichen Verläufen: 7 Boulder-Versuche, 12 kurze, 10 Kettlebell-Sätze richtig; 15 Sätze à 30 s / 30 s Pause nur 2 (Pause zu kurz, wird über Bestätigungen gelernt). Nicht im Browser angesehen.
- PR #176 und #177 gemergt 25.11. Wartet auf: Rückmeldung der Nutzerin an echten Einheiten.

## Schlaf nach Menge und Qualität (25.11.)
- Konzept `docs/konzept-schlafqualitaet.md` freigegeben, umgesetzt in `lib/schlaf.ts` (`sleepScore`, `sleepSentence`, `sleepRows`, `spo2Warning`).
- Ring Schlaf (Heute, Detailseite, Tagesblatt) zeigt Gesamtwert 0–100 mit Wort; Detailseite: Kacheln Menge/Erholsam, Satz mit schwächstem Baustein, Faktoren ohne Legende, Karte „Wach und Sauerstoff“ entfernt (Sauerstoff nur noch als Warnzeichen).
- Readiness (`computeTarget`, `readinessFactors`) und Coach-Kontext nutzen den eigenen Wert statt Garmins `sleep_score`. Muster (`lib/muster.ts`, `insights.ts`) und Gewohnheiten (`habitStats.ts`, Zeile „Schlafwert“) nutzen `sleepScores()` statt `sleep_score`.
- `sleep_score` aus `Daily` (lib/garmin.ts) entfernt, App nutzt ihn nirgends mehr. Offen für Daten (Freigabe nötig): Uhr-Readiness `supabase/functions/watch/target.ts` Faktor SCHLAF auf eigenen Schlafwert umstellen, Feld `sleep` in der Uhr-Antwort streichen, `garmin-sync` hört auf zu speichern, danach Migration `drop column sleep_score`.
- Nachkalibriert (Nutzerin: Werte zu hoch): typische Nacht etwa 80 statt 95–100, siehe Konzept 5a.
- Prüfen mit echten Daten: ob `awake_count`, `sleep_awake_s`, `sleep_start_min` zuverlässig gefüllt sind; Gewichte ggf. nachziehen.

## Coach schreibt Tagesempfehlung und Monatsrückblick (25.11.)
- Variante A freigegeben. `lib/briefing.ts` (`useBriefing`): ruft die bestehende Funktion `coach` mit fester Frage und `buildCoachContext()` auf, speichert in `settings.data.briefing.{tag,monat}` mit Schlüssel (Tag; Monat: Tag + Anzahl Veränderungen), ↻ schreibt neu. Rendering `components/ui/CoachText.tsx` (erste Zeile Lage, „- “ Liste, **fett**).
- Heute: `components/heute/Tagesempfehlung.tsx` „Für heute“ statt `DaySentence` (nur heute, nicht bei Warnzeichen; Coach aus oder Fehler → `DaySentence`). Gesundheit: `components/gesundheit/DeinMonatKarte.tsx`, Liste hinter `Details id="monat.liste"`, ohne Veränderungen keine Anfrage.
- Mit `briefing: true` (PR Coach-Funktion): kein Chat-Verlauf, kein Tageslimit.
- Erklärkarten geprüft (9 Stellen): Training-Status (wiederholte „Was das heißt“) und Zyklus-Gewohnheiten (reiner Hinweis) entfernt; die übrigen sieben nennen eigene Zahlen und bleiben.

## Hinweistexte entfernt (25.11.)
- Wunsch der Nutzerin, dauerhaft als Regel in `CLAUDE.md` (Arbeitsweise). `PageHead.sub` ist optional, alle festen Untertitel entfernt (bleiben: Coach „Ausgeschaltet“, Nutzung, neue Hinweise, Konto). Rund 55 Bedienhinweise, Rechenwege, Legenden-Sätze und „keine Diagnose“-Sätze entfernt, ebenso die Karte „So geht die App mit deinen Werten um“ (Körper).
- Geblieben: Leerzustände, Warnzeichen (Fieber, lange erhöhte Werte), Medikamenten-Hinweis ohne geprüfte Quelle, Inhalt hinter „Details“ (Grundlagen, WHO-Quelle), Satz in Einstellungen „keine Diagnosen“.

## Tagebuch passend zur Zyklusphase (25.11.)
- Wunsch der Nutzerin. Phase wie auf Zyklus (`zDiary`: Tagebuch 200 Tage + Garmin-Zyklen + Eisprung-Zeichen, `cycleToday`). Blutung kompakt (`pill-sm`) mit „Zyklustag x · Phase (geschätzt)“ darüber. Eisprung-Zeichen offen im Eisprung-Fenster oder wenn eines eingetragen ist, sonst Pille „+ Eisprung-Zeichen“.
- Symptome: Reihe „Passt zu jetzt“ = eigene Muster (`symptomeUmTag` in `lib/zyklusAuswertung.ts`: in mindestens der Hälfte der letzten bis zu 4 Zyklen am Zyklustag ±1, Zusatz „· oft“), dann typische der Phase (`PHASE_SYMPTOME` in `lib/catalog.ts`), höchstens 6. Darunter „Sonst oft“ wie bisher.

## Uhrzeiten im Plan entfernt (25.11.)
- Wunsch der Nutzerin: keine Uhrzeiten bei geplanten Einheiten. Anzeige in `TodayPlan` und `TagTraining` entfernt, neue Einheiten ohne Zeit (`DEFAULT_TIMES` gelöscht). Spalte `time` bleibt in der Datenbank.
- Uhr: Funktion `watch` schickt keine Uhrzeiten mehr (Freigabe 25.11.).

## Konzept Einfach bedienen (PR #146, Entwurf, 25.11.)
- Dritte Runde nach Aufräumen und Bündeln. Prompt `docs/prompt-einfach.md`, Konzept `docs/konzept-einfach.md`, Skizze `docs/entwurf-einfach.html`, Fotos `docs/bilder/einfach/`.
- Prüfung mit Beispieldaten über einen nachgebauten Supabase-Server (Playwright, 390 × 844). Größte Hürden: kein zentraler Kalender, keine Liste aller Aktivitäten („Alle ›“ auf Heute führt ins Leere), Status-Block über sechs Trainingsreitern, Zyklus 6,7 Bildschirme.
- Vorschlag: `/kalender` mit Ebenen-Pillen und Zeitraum-Auswahl, Training nur noch Übersicht · Auswertung (Sportarten als eigene Seiten, Alle Aktivitäten am Ende), Pillen-Baustein mit drei Arten, gemerkt in `settings.data.ansicht` (keine Migration). Acht Pakete, alle OF.
- Freigegeben 25.11. mit Antworten (Logbuch): Tagebuch speichert sofort, Training Übersicht · Auswertung, Zeitraum im Kalender, Reihenfolge wie Tabelle. Karate als Paket 9 (A + B, Zielkarte C).
- Fehler behoben: Verletzungshinweis nennt den Kyu der nächsten Prüfung (`kyuHinweis` in `lib/health.ts`), geprüft mit Ziel 4. Kyu.
- Paket 1 Pillen (PR #147): `components/ui/Pille.tsx` und `lib/ansicht.ts`. Gemerkt wird sofort im Gerät (localStorage `hc-ansicht`) und gesammelt nach 0,8 s in `settings.data.ansicht` (frisch laden, nur geänderte Schlüssel zusammenführen). Kalender-Ebenen merken sich die Wahl je Ort (`kalender.training`, `kalender.zyklus`). Alle `.pill` haben jetzt eine Tap-Fläche von 44 px (`::after`). Geprüft: Wahl bleibt nach Neuladen und auf einem zweiten Gerät.
- Paket 2 Alle Aktivitäten (PR #148): `components/training/AlleAktivitaeten.tsx`, vorerst unter Training › Kalender (zieht mit Paket 4 ans Ende der Übersicht). Lädt alle Garmin-Einheiten (ohne „ignorieren“) und erledigte `planned_sessions` ohne Garmin-Einheit derselben Sportart am Tag. Filter gemerkt unter `training.aktivitaeten`, Suche über Name und Sportart, 20 je Schritt. Heute „Alle ›“ → `/training?t=kalender#aktivitaeten`.
- Paket 3 zentraler Kalender (PR #149): `app/kalender/page.tsx`, `components/kalender/KalenderView.tsx`, Einstiege in `lib/kalender.ts` (ohne „use client“, weil die Server-Seite sie prüft). `Monatskalender` hat neue Ebenen Gewohnheiten (Strich, Sage), Krank & verletzt (Quadrat, Amber, nur bis heute), Medikamente (Ring, Violett, Bedarfs-Einnahmen), Schlaf (Halbkreis, unter dem 30-Tage-Bereich); Daten über `CalendarSection` (Props `ebenen`, `start`, `merken`, `tag`, `kompakt`). Vorwahl je Einstieg, gemerkt unter `kalender.zentral.<von>`; vorgewählte Pillen stehen vorn. `PageHead` hat `kalender="<von>"` (Tagebuch, Training, Zyklus, Gesundheit), Datum auf Heute ist ein Link. Tagesblatt `kompakt` ohne Kacheln.
- Grenze: Marken nur für die 180 Tage aus `loadInsightData`.
- Training-Tagesblatt ohne Kacheln (PR #151, Wunsch der Nutzerin).
- Paket 4 Training (PR #152): Reiter Übersicht · Auswertung (`?t=kalender` → Übersicht, `?t=insights` → Auswertung, `?t=karate|kettlebell|klettern` leitet auf `/training/karate|kettlebell|bouldern`). Übersicht: `RatioCard` kompakt (Rechenweg, Erklärkarte, Intensitätsminuten, Mit Alltag hinter `Details id="training.status"`), `CalendarSection woche kompakt` (Wochenstreifen + Tagesblatt, „Kalender ›“), Kacheln „Deine Sportarten“ (Trainingstage in 4 Wochen, `lib/sportSeiten.ts`), `AlleAktivitaeten`. Auswertung mit `useAbschnitte("training.auswertung")`: Ziel · Verlauf · Woche · Insights. Sportseiten: `components/training/SportSeite.tsx`.
- Gemessen mit Beispieldaten: Übersicht 4,7 Bildschirme (davon gut 2 Aktivitätenliste), Auswertung 7,1 mit allen Abschnitten an, Karate 2,6.
- Paket 5 Zyklus (PR #153): `components/zyklus/ZyklusWoche.tsx` (Wochenstreifen mit Phasenfarbe, Wort und Satz, „Kalender ›“) statt `CycleCalendar` (gelöscht). `useAbschnitte("zyklus")` in `ZyklusPage`: Werte · Symptome an, Gewohnheiten · Perioden zuerst aus. `CycleHistory teil="perioden"|"symptome"`. Gewohnheiten-Balken hinter `Details id="zyklus.gewohnheiten"`. `#perioden` schaltet den Abschnitt ein und scrollt hin (`einschalten` in `useAbschnitte`). Länge mit Beispieldaten 6,7 → 3,4 Bildschirme.
- Paket 6 Zeitraum (PR #155): `components/kalender/Zeitraum.tsx` (`ZeitraumLeiste`). Im zentralen Kalender (`CalendarSection zeitraum`): langes Drücken 0,45 s (`onLangDruck` in `Monatskalender`) oder „Mehrere Tage wählen“ setzt den Anfang, Tipp setzt das Ende. Aktionen: Periode (nur `bleeding` je Tag bis heute, andere Felder bleiben), Krank (`illnesses` insert, bis heute = offen), Gewohnheit (`influences` ergänzen), Vergleichen (Schnitt gegen 30 Tage davor, ±5 % = „etwa wie sonst“). `PeriodBackfill` bleibt für Ändern/Entfernen, mit Link zum Kalender.
- Paket 7 Tagebuch (PR #156): speichert 0,6 s nach dem letzten Tipp (`dirty` + Timer, `saveRef`), Status „Speichert …“/„✓ Gespeichert“ oben rechts; nach dem Speichern wird nur `history` nachgeführt, nicht neu geladen (sonst gehen schnelle Tipps verloren). Tageswechsel speichert vorher, keine Rückfrage mehr. Datum ist ein Knopf und öffnet `Monatskalender` im `EditSheet` (Verlauf 120 Tage geladen, „oben genutzt“ weiter aus 28 Tagen). Raster „Verlauf, 4 Wochen“ und Hinweise entfernt, Link „Verlauf im Kalender“.
- Paket 8 Details (PR #157): Balken und Grundlage der Musterkarten (Gesundheit „Weitere Muster“ `muster.<key>`, Training Insights `insights.<key>`), Grundlage in `ZusammenhangListe` (`zusammenhang.<mit>`), Gründe und Rechenweg des Tagesziels (`ziel.gruende`, Satz „Stufe heute“ bleibt sichtbar), Empfehlung je Sportart (`ziel.sportarten`) hinter `Details`. Abschnitts-Pillen: Gesundheit › Überblick (Was dir guttut · Dein Monat · Muster), eingebettete Verläufe unter `/wert/schlaf|stress|belastung` (Kurve · Bereich · Phasen · Monat, Kurve und Bereich zuerst an; `VerlaufDetail zeigt`). Längen: Gesundheit 3,8 → 3,4 (ohne Muster 1,9), Auswertung 7,1 → 6,2, Schlaf 4,4 → 3,8.
- Paket 9 Karate (PR #159): `Zielkarte` oben (Ring sitzt/gesamt, Zeit bis zur Prüfung, Satz; Datum hinter `Details id="karate.datum"`, offen solange kein Datum). „Als Nächstes üben“ (`KarateUeben art="naechstes"`), Programm mit Kyu-Pillen, einer Gruppe zur Zeit (`karate.gruppe`, inkl. „Eigene“), Filter „Noch zu üben · Alles“ (`karate.filter`), Wiederholung unter Kata; Trainings je Woche, Verletzungshinweis und Quelle hinter Details. Auswahl in `lib/karate/ueben.ts`: übe ich vor offen, lange nicht dran zuerst, Gruppen gemischt, bei aktiver Verletzung kein Kumite, 4 Punkte; Tagesauswahl in `settings.data.karate.ueben`, zuletzt dran in `karate.zuletzt`. Heute › Heute steht an: Zeile „Heute üben: …“ bei geplantem Karate (`KarateUebenZeile`). Einheit-Seite: „Was saß heute?“ bei Karate. `saveKarate` lädt Einstellungen frisch (sonst gingen `ueben`/`zuletzt` verloren). Training-Kachel Karate zeigt Fortschritt (`KarateStand`).
- Zielkarten Bouldern und Kettlebell (PR #160): `lib/ziele.ts` (`kbZiel`, `boulderZiel`, nur aus vorhandenen Daten), `Zielkarte` oben auf `/training/bouldern` (ersetzt Karte „Ziel 6A“) und `/training/kettlebell` (ersetzt Kopf „Aktiver Plan“), Kacheln über `ZielStandKurz` (ohne Plan oder Einträge: Trainingstage in 4 Wochen).
- Konzept Einfach Pakete 1–9 umgesetzt. Nächster Schritt: Sichtung durch die Nutzerin auf dem iPhone.

## Karate-Prüfungsprogramm (PR #143, 25.11.)
- Konzept `docs/konzept-karate-pruefungen.md`, freigegeben 25.11. Training › Karate: Kyu-Chips 5.–1., Ring „x von y sitzen“ mit Satz, Gruppen Kihon/Kata/Kumite/Begriffe, Wiederholung eingeklappt, eigene Punkte je Kyu. Drei Stufen per Tipp, Kata und Kumite klappen in Teile auf. „X. Kyu bestanden“ ab Prüfungsdatum, dann rückt der nächste Kyu nach.
- Programm in `lib/karate/programm.ts` nach **DKV Shotokan** (PO ab 01.01.2023, Stand 09.12.2025), von der Nutzerin freigegeben. Gruppen Kihon (Kennung je Grad `kihon.<kyu>.<nr>`), Kata (global `kata.<name>`, Teile), Anwendung, Kumite (je Grad, Teile = Angriffe), Begriffe (zählen nicht im Ring). Hinweise und Kürzel über dem Kihon. Einstellungen `karate.ziel`, `karate.pruefungen[kyu]`, `examDate` bleibt Datum der aktuellen Prüfung (Coach).
- Erledigt 25.11.: Hinweis bei Verletzung nennt den aktuellen Kyu.
- Gemergt 25.11., Migration grün. Nächster Schritt: Nutzerin prüft Training › Karate.













## App-Symbol Blatt mit Puls (25.11.)
- Wunsch der Nutzerin: Vorschlag B statt Ensō. `public/icons/icon.svg`, `icon-dark.svg` und alle PNG (180, 192, 512, 1024) neu, `enso.svg` → `mark.svg` (PIN-Sperre). Login und Seitenleiste nutzen weiter `icon.svg`.
- Aufs iPhone kommt es erst nach Löschen und neu „Zum Home-Bildschirm“.
- Offen für Daten: Store-Icon der Uhr (`watch/store/`) zeigt noch den Ensō.

## Bug: Eisprung an Zyklustag 20 (25.11.)
- Meldung der Nutzerin: Heute zeigte an Tag 20 von etwa 27 „Eisprung“. Ursache: Ein eingetragenes Eisprung-Zeichen galt ungeprüft als Eisprungtag.
- `lib/cycle.ts` `ovulationDay`: Zeichen zählt nur, wenn danach noch mindestens 10 Tage bis zur üblichen Zykluslänge bleiben (`LUTEAL_MIN`), sonst gilt die Schätzung (Länge − 14). Temperaturanstieg allein zählt für den Vortag.
- Erledigt: Nutzerin hat am 25.11. bestätigt, Tag 20 zeigt „Luteal früh“.

## Gewohnheiten im Monat und Monatsrückblick entfernt (PR #140, 25.11.)
- Wunsch der Nutzerin: „Dein Monat“ ersetzt beide. `MonthReviewCard` gelöscht, Karte „Gewohnheiten im …“ aus `OverviewSection` entfernt, tote Stile (`review-*` außer count/number/unit, `habit-month-*`, `habit-week*`) entfernt.
- Wege zu jeder Gewohnheit (CLAUDE.md: jede Gewohnheit hat eine Seite): Tasten unter „Was dir guttut“ (`.habit-link`). CLAUDE.md, `docs/design-konzept-dunkel.md`, `docs/konzept-buendeln.md` angepasst.

## Bündeln Baustein Raster und Rückblick (PR #139, 24.11.) · Konzept Bündeln fertig
- `components/ui/Raster.tsx`: Kästchen-Raster (Wochen × 7, Monatsnamen, Legende), `tone` training/neutral. Genutzt in `HabitCard` (24 Wochen) und `HabitDetail` (13 Wochen). Tagebuch-Raster (Zeile je Symptom, Stärke) bleibt eigen.
- `lib/deinMonat.ts` + Karte „Dein Monat“ auf Gesundheit › Überblick (vor „Gewohnheiten im …“): Werte mit deutlicher Änderung (`monatsBlick.deutlich`: halbe Bereichsbreite, sonst 10 %, nach Runden sichtbar), Training je Sportart und Gewohnheiten (bis heute gegen dieselben Tage im Vormonat, ab 2 bzw. 3 Unterschied). Sätze in `lib/monat.ts` ohne Verb („Schritte: im November im Schnitt …“).
- Offene Frage an die Nutzerin: Laut Vorschlag sollten Monatsrückblick Training und „Gewohnheiten im Monat“ in „Dein Monat“ aufgehen. „Gewohnheiten im Monat“ verlangt CLAUDE.md im Überblick, deshalb beide vorerst geblieben.
- Nächster Schritt: Sichtung durch die Nutzerin am 25.11. (PR #133–#139, Fotos in `docs/bilder/buendeln-*`).

## Bündeln Baustein Zusammenhänge (PR #138, 24.11.)
- `components/ui/Zusammenhang.tsx`: `Zusammenhang` (Kopf, Satz, Sicherheit) und `ZusammenhangListe` (aus `Analysis`, mit Grundlage und „Ein Zusammenhang, kein Beweis“). `Finding.sicherheit` in `lib/muster.ts`: deutlich ab 16 Ereignistagen und je Seite 10 Tagen.
- Eingesetzt: Gesundheit › Weitere Muster (Anzeichen), Körper › Wadenkrämpfe (Überschrift ohne „deutliche“, weil die Sicherheit jetzt je Eintrag steht).
- Bewusst nicht: HRV-Vergleiche je Gewohnheit/Phase (Mittelwerte, keine Häufigkeiten), Korridor „Was davor war“, Training-Insights.

## Bündeln Baustein Wert-Seite (PR #137, 24.11.)
- `app/wert/[name]/page.tsx`: Ring-Seiten (`HeuteDetail`), bei Schlaf/Stress/Belastung darunter `VerlaufView mode="eingebettet"` (Anker `#verlauf`); Werte aus `METRIC_NAMES` (`lib/heuteDetails.ts`, ohne „use client“, Typprüfung gegen `MetricKey` in `lib/garmin.ts`) mit `VerlaufView mode="wert"`; `gewohnheit-<key>` → `HabitDetail`.
- Wichtig: `lib/garmin.ts` ist „use client“, auf dem Server ist `METRICS` nur ein Platzhalter. Prüfungen in Server-Seiten nie mit `in METRICS`.
- `lib/monat.ts` + `components/wert/DieserMonat.tsx`: Schnitt Monat/Vormonat, Tage im Bereich, bester Tag, Satz; `deutlich` für „Dein Monat“ (Baustein 7).
- Verlauf-Übersicht öffnet Werte per Link auf `/wert/<name>`; alte Adressen leiten weiter; interne Links umgestellt.
- Bewusst nicht: Punkte im Diagramm öffnen noch kein Tagesblatt; Highlights und Dieser Monat überschneiden sich teilweise (Highlights = gewählter Zeitraum, Monat = Kalendermonat).

## Bündeln Baustein Kalender mit Ebenen (PR #136, 24.11.)
- `components/kalender/Monatskalender.tsx`: Monat mit Phasenbändern (Vorlage 02), Ebenen Zyklus · Training · Symptome als Tasten, Punkte je Sportart (voll erledigt, hohl geplant), Symptome Amber, gewählter Tag hell, Tipp → `onPick`. Props `ebenen`, `start`, `punkte`, `onMonth`, `head`, `footer`.
- Training: alles an, Kalender links, Tagesblatt rechts. Zyklus (`CycleCalendar` ist jetzt ein dünner Rahmen): Zyklus und Symptome an, Training zuschaltbar (aus `data.acts` und `data.done`), Tipp öffnet Tagesblatt im Blatt.
- Entfernt: altes Raster und Filter Alles/Training/Zyklus im Trainingskalender, tote Stile (`cal-dots`, `ph-*-bg`, `data-phase`, `segmented-3`, `legend-period`). Garmin-Perioden kommen über `data.diary` (schon zusammengeführt), `loadPeriodDays` dort nicht mehr nötig.

## Bündeln Baustein Tagesblatt (PR #135, 24.11.)
- `components/tag/Tagesblatt.tsx`: Kopf mit Zyklustag (Vorlage 02), Auf einen Blick (Readiness, Schlaf, Belastung, HRV, Ruhepuls, Stress; Kacheln `--card-2`, Vorlage 09), Training (`TagTraining.tsx`, aus `CalendarSection` herausgelöst: planen, erfassen, Garmin), Tagebuch (Zusammenfassung, „Im Tagebuch bearbeiten ›“ → `/tagebuch?tag=`), Besonderes (Krank, Verletzt, Wadenkrampf, Hitzewallungen). Prop `bare` ohne Karte und Datum.
- Trainingskalender: Tagesblatt statt Tageskarte, `TwoCol` (ab 1360 px bzw. 1024 px ohne Coach-Spalte nebeneinander). Zyklus-Kalender: Tage sind Knöpfe, öffnen das Tagesblatt im `EditSheet` (`instant`, „Fertig“).
- Bewusst noch nicht: Heute ‹ › bleibt bei Heute; Punkte in Diagrammen öffnen das Tagesblatt noch nicht (kommt mit der Wert-Seite).

## Bündeln Baustein Eintragen-Blatt (PR #134, 24.11.)
- `components/ui/EditSheet`: neue Props `instant` (nur „Fertig“, jede Änderung speichert sofort), `saveLabel`, `error`; `onSave` optional.
- Medikamente: `MedSheet` ersetzt `AddMed` und `EditMed` (Anlegen und Ändern, Löschen nur bei früheren Mitteln). Körper: Liste „Ändern“ öffnet Blatt mit Stepper und Löschen (vorher Sprung nach oben und Browser-Rückfrage). Wadenkrampf: Ändern im Blatt mit `instant`, Löschen mit Rückfrage im Blatt.
- Bewusst nicht: Krank & verletzt (geführter Ablauf, Ändern schon im Blatt), Körper-Stepper zum Eintragen, Tipp-Felder im Tagebuch, Periode nachtragen (Tagebuch mit Datum), Kettlebell-Plan, Bouldern, Karate (Listen-Zeilen).
- Testumgebung für Fotos mit Beispieldaten: Playwright fängt Supabase-Aufrufe ab (Skripte nicht im Repo; Aufbau: Sitzung in localStorage `sb-localhost-auth-token`, `page.route` auf `http://localhost:3999/**`, Dev-Server mit `NEXT_PUBLIC_SUPABASE_URL=http://localhost:3999`).
- Nächster Baustein: 3 Tagesblatt.

## Bündeln Baustein Einordnung und Zeitraum (PR #133, 24.11.)
- `lib/einordnung.ts` (`bereichWort`, `bereichSeit`, `zielWort`, `lageIn`, `gross`): genutzt von `positionText`, Korridor, FactorList, GlanceTiles, DayBars, LineBand, RingRow, LoadCard. Einheitlich „über/unter deinem Bereich“, „unter/im/über dem Ziel“.
- `lib/zeitraum.ts` + `components/ui/SpanSwitch.tsx`: Heute · 7 T · 30 T · 3 M · 6 M · 1 J. Verlauf nutzt alle (Heute zuschaltbar, Standard 30 T), Belastung über die Zeit ohne 1 J (180 Tage Daten). `lib/verlauf.ts` `Span` = `Zeitraum`.
- Bewusst noch nicht: Zustände (Cardio/Muskeln) und Readiness-Stufen bleiben in `lib/belastungZeit.ts` und `lib/cycle.ts`; feste Fenster (Tagebuch 4 Wochen, Ziel und Ist 14 Tage) kommen mit Wert-Seite und Raster.
- Nächster Baustein: 2 Eintragen-Blatt.

## Wochenvorlage raus, Training im Kalender (PR #130, 24.11.)
- `CalendarSection`: Karte Wochenvorlage entfernt, „+ Sport“ an jedem Tag: kommende Tage planen, heute und früher erfassen im `EditSheet` (Dauer 30/45/60/90 oder eingetippt, Anstrengung 1–10, beides freiwillig). „Erledigt“ und „Bearbeiten“ öffnen dasselbe Blatt. `HabitCard`: Wochenziel mit − und + (`settings.trainingDaysGoal`, Start 4), zählt erfasste Einheiten. `Data.done` (erledigte `planned_sessions`) fließt in Trainingstage, Muskelbelastung und Coach.
- Konzept Bündeln: `docs/konzept-buendeln.md`, Prompt `docs/prompt-buendeln.md`, Entwurf, wartet auf Freigabe (4 offene Fragen).
- Gemergt 24.11., Migration grün. Nächster Schritt: Rückmeldung der Nutzerin zum Erfassen; Antworten auf die 4 Fragen im Konzept Bündeln.

## Belastung über die Zeit (PR #129, 24.11.)
- Konzept `docs/konzept-belastung-ueber-zeit.md`. `BelastungZeitCard` ersetzt `LoadTrendCard` (gelöscht). Rechnung `lib/belastungZeit.ts` (`series`, `cardioPerDay`, `tiredCheck`, `musclePerDay`, `verteilung`). Die Karte lädt `kb_sets` und `rpe` selbst (180 Tage). Coach bekommt beide Zustände.
- Geprüft mit Beispieldaten auf einer Testseite (gelöscht). Nächster Schritt: Rückmeldung der Nutzerin, vor allem zu den Startwerten der Muskelpunkte (÷ 40, Karate halb, Anstrengung 5).

## Säulen-Diagramme: Achse rechts (24.11.)
- `DayBars`: Achsenbeschriftung in einem Rand rechts (Breite aus der längsten Beschriftung), stand vorher links über der ersten Säule (Intensität, Diese Woche).

## Belastung wie bei Bevel (PR #127, 24.11.)
- Konzept `docs/konzept-belastung-skala.md`. Abflachende Skala (`loadToPct` in `lib/alltagslast.ts`), persönliches Ziel (`usualLoad`, `targetBand` in `lib/insights.ts`), `loadLabel` („unter 1 %“), `ringSplit` (Ring über 100 % voll, Anteile bleiben). `HARD_DAY_PCT`/`MID_DAY_PCT` zentral in `lib/insights.ts`. Wert je Einheit in % (Heute, Einheit-Seite mit Garmin-Last als Notiz). Satz „Bisher ist heute keine Belastung gemessen.“ statt „nur aus dem Training“ bei 0.
- Nächster Schritt: Rückmeldung der Nutzerin nach ein paar Abrufen (Vergleich mit Bevel).

## Keine Hinweise zu fehlenden Garmin-Daten (PR #123, 24.11.)
- Wunsch der Nutzerin: Zeilen wie „Stress im Tagesverlauf ist bei Garmin nicht abrufbar.“ nicht mehr zeigen. `useGarminSync` liefert kein `note` mehr, `HeuteView` zeigt nur noch echte Fehler. Die Funktion `garmin-sync` schickt die Hinweise weiter mit, sie werden ignoriert.
- PR #125: auch auf anderen Seiten raus: Wachphasen (`HeuteDetail`, nur der Satz „keine Diagnose“ bleibt), Stress-Detail (nur der Link zum Verlauf bleibt), Einheit-Seite („Garmin hat … keine Belastung geliefert“). `SyncResult` ohne Hinweisfelder. Echte Fehlermeldungen (z. B. fehlende Datenbank-Spalte beim Speichern) bleiben.

## Erklärkarte je Ring, Ringe Zyklus und Intensität (PR #119, 24.11.)
- `RingRow` meldet nach dem Wischen den Ring in der Mitte (`onCenter`), `HeuteView` gibt ihn als `focus` an `DaySentence`. Texte je Ring in `components/heute/DaySentence.tsx` (Zubettgehzeit aus dem Median von `sleep_end_min` der letzten 14 Nächte minus Bedarf heute Nacht).
- Neue Ringe: Zyklus (öffnet `/zyklus`, Terracotta, bei Menstruation `menses`) und Intensität (`weekIntensity` gegen 150 min, Detailseite `/heute/intensitaet`). Reihenfolge: Zyklus, Energie, Schlaf, Readiness, Belastung, Intensität, Stress.
- Rondell oder alle nebeneinander hängt jetzt an der Breite (`staticMin`, Klasse `.is-static`), nicht mehr an 768 px: am Computer mit Coach-Spalte (1024) ist es das Rondell, bei 1440 stehen alle sieben nebeneinander.

## Dein Tag als Rondell (PR #112, 24.11.)
- `components/heute/RingRow.tsx`: fünf Kopien der Reihe (`COPIES`, echt nur `MID`, Kopien `aria-hidden`/`tabIndex -1`), nach dem Wischen (Scroll-Pause bzw. `scrollend`) Sprung zurück in die mittlere Kopie. Größe per CSS-Variable `--k` (JS, nur bis 767 px), Ringe immer 120 px, verkleinert mit `transform`.
- Tipp auf äußeren Ring dreht ihn in die Mitte (`onTap`), Tastatur-Fokus ebenfalls. Ab 768 px Kopien ausgeblendet, Größe fest (`--s` 0,77 / Readiness 1).
- Nächster Schritt: Rückmeldung der Nutzerin auf dem iPhone (Gefühl beim Wischen, Abstand der Ringe `flex: 0 0 112px`).

Zuständig für `app/`, `components/`, `public/`, `app/globals.css`, `docs/design-*`. Regeln: `docs/konzept-zwei-instanzen.md`.

## Training-Insights (PR #101, 23.11.)
- Einheit-Seite `app/training/einheit/[id]` → `components/training/UnitDetail.tsx`, Reiter „Insights“ in `TrainingView` → `components/training/InsightsSection.tsx`, Rechnung in `lib/trainingInsights.ts`. Aktivitäten in `CalendarSection`, `TodayPlan` und `RecentActivities` verlinken auf die Einheit. Training-Muster mit Ergebnis zusätzlich in `OverviewSection` („Weitere Muster“), letzte Einheit im Coach-Kontext.
- Beide Seiten laden `garmin_activities` mit `select("*")`, damit sie ohne die neuen Spalten weiterlaufen. `loadInsightData` bleibt unverändert.
- PR #103: Zeitstrahl mit zwei Achsen (Puls links, Belastung rechts) und Legende. PR #104: `SportPicker` auf der Einheit-Seite schreibt `sport_override`/`sport_label`; „Sonstiges“ ohne Namen wird nicht verglichen.
- Muster „Ruhetage zwischen harten Tagen“ (`restDaysPattern`, PR #110) umgesetzt, Konzept damit vollständig.

## Sport und Stress aus Garmin im Tagebuch (PR #108)
- `TagebuchView`: Kachel zeigt „· aus Garmin“ (`auto_set`), Abwählen schreibt beim Speichern `auto_off`, Speichern setzt `manual = true`.
- Einträge mit `manual = false` gelten als `garminOnly` (`markAutoRows` in `lib/insights.ts`, angewandt in `insightData`, `ZyklusPage`, `VerlaufView`) und zählen in „mit und ohne“ nicht als „ohne“ (`splitDays`, `insights.ts`, `zyklusSeite.ts`). Diese Loader lesen das Tagebuch jetzt mit `select("*")`.

## Stand in einem Satz
Sammelliste Runde 2 (Punkte 14–21) umgesetzt in PR #83, inklusive Teil A der Datenaktualisierung.

## In Arbeit
- PR #97 (Zweig `claude/bold-thompson-n6ty19`, `[OF]`): Hauttemperatur komplett aus App, lib und Konzepten entfernt (Typ `temperatur`, Infekt-Erkennung nur noch Ruhepuls+HRV, Gewohnheiten, Verlauf, Zyklus, Coach-Kontext). Schlaf-Seite: neue Karte „Wach und Sauerstoff in der Nacht“ (`awake_count`, `sleep_awake_s`, `spo2_avg`, `spo2_low`, Typen in `lib/garmin.ts`). Stress-Hinweis „Garmin liefert den Verlauf nicht“ stand schon da. Nächster Schritt: Rückmeldung der Nutzerin, dann mergen (keine Migration, keine Funktion).
- Keine offene Arbeit. PR #83 (Zweig `claude/tender-archimedes-h1rwvr`): Sammelliste Runde 2.
  Neu: `components/charts/useChartWidth.ts` (Charts zeichnen in echter Breite, `grownHeight`), `monotoneCurve`/`smoothBand` in `scale.ts`, `usePick(..., w, shared)` für gemeinsamen Tag, `components/verlauf/VerlaufGroup.tsx` (Gruppen, `?m=` öffnet weiter die Detailansicht), `components/ui/DayPick.tsx`, `components/ui/EditSheet.tsx` (natives `<dialog>`), `lib/anzeichen.ts` und `SIGNS`/`ALL_SYMPTOMS` in `lib/catalog.ts`, `components/heute/SignHintCard.tsx`, `lib/refresh.ts` (`useRefresh`, `useToday`, `announceNewData`), `app/version/route.ts` und `NEXT_PUBLIC_BUILD_ID` in `next.config.ts`.
  `useGarminSync(data, enabled)` ruft kein `onSynced` mehr auf, sondern `announceNewData()`; Seiten laden über `useRefresh` neu.
  Nächster Schritt: Rückmeldung der Nutzerin. Offen: Tagebuch lädt bewusst nicht automatisch neu (ungespeicherte Änderungen).
- Keine offene Arbeit. PR #77 (Zweig `claude/kind-keller-hmdy0s`): Sammelliste `docs/sammelliste-oberflaeche.md` komplett, Web-App nach `docs/konzept-web-app.md`.
  Neu: `components/SideNav.tsx`, `components/CoachPanel.tsx`, `components/ui/TwoCol.tsx`, `lib/layout.ts` (Breiten, Coach-Spalte), `components/charts/pick.tsx` (Antippen in Charts), `components/heute/ActivityQuestion.tsx`, `lib/ovulation.ts`. Eisprung ist jetzt eigene `PhaseGroup`. `sportOf(a)` statt `sportOfGarmin(a.type_key)` (eigene Zuordnung zuerst). PIN nur iPhone (`pinRequired`).
  Nächster Schritt: Rückmeldung der Nutzerin; danach evtl. zwei Spalten für Training › Kalender und Gesundheit › Überblick/Medikamente.
- Detailseiten nach Whoop sind mit PR #78 gemergt (`FactorList`, `ReadinessCard`/`HrvCard`/`StressCard` entfernt). Stift zum Wählen von Ringen und Kacheln: noch nicht freigegeben, nur vorgeschlagen.

## Wartet auf
- Nutzerin: Rückmeldung zu PR #83 (`AUFGABEN.md` Abschnitt „Sammelliste Runde 2“)
- Daten: Teil B der Datenaktualisierung (siehe unten)
- Daten: Spalten `garmin_activities.sport_override/sport_label` und `diary_entries.ovulation_signs` (siehe unten). Bis dahin blendet die Oberfläche beides aus.
- Nutzerin: Rückmeldung zu PR #77 (`AUFGABEN.md` Abschnitt „Sammelliste Anpassungen“)
- Nutzerin: Rückmeldung zur neuen Seite Heute (`AUFGABEN.md` Abschnitt „Heute als Einstiegsseite“)
- Nutzerin: Rückmeldung zu Heute, Zyklus und Training im Design „dunkel 2“ (`AUFGABEN.md` Abschnitt 10)
- Nutzerin: Rückmeldung zur Seite Zyklus (`AUFGABEN.md` Abschnitt 6)

## Für die andere Rolle
- Daten: Temperatur-Bitte ist mit PR #97 erledigt. Die Uhr-Funktion `watch` und `garmin-sync` habe ich nicht angefasst.
- Daten: **Freigegeben am 23.11.** Konzept `docs/konzept-datenaktualisierung.md` Teil B: Abruf alle 2 Stunden von 8 bis 22 Uhr (Europe/Berlin, 1 Tag), alle Abrufe in `garmin_sync_runs` protokollieren (auch die aus der App), läuft schon einer, keinen zweiten starten, bei „zu vielen Anfragen“ 2 Stunden Pause. Die App prüft derzeit nur das Alter von `garmin_daily.synced_at` und merkt sich ihren letzten Versuch je Gerät; sobald B3 steht, kann sie die Sperre und laufende Abrufe aus `garmin_sync_runs` lesen.
- Daten: Der Coach-Text in `supabase/functions/coach` nennt die 7-Tage-Summe evtl. noch „Last“; die App sagt jetzt „Belastung“. Die App schickt jetzt auch Anzeichen (z. B. `hals_rau`, `nase_zu`) als Symptome mit.
- Daten: **Freigegeben am 23.11.** Zwei Migrationen für die Sammelliste (`docs/sammelliste-oberflaeche.md`). Die Oberfläche liest und schreibt diese Namen, bitte so anlegen:
  - `garmin_activities.sport_override text null` (Werte `karate|kettlebell|klettern|ausdauer|sonstiges|ignorieren`) und `garmin_activities.sport_label text null` (eigener Name bei „Anderes“). `garmin-sync` darf beide beim Upsert nicht überschreiben. Update-Recht für die eigene Zeile per RLS.
  - `diary_entries.ovulation_signs text[] not null default '{}'` (Werte `test|mittelschmerz|schleim|temperatur`).
  Bis die Spalten da sind, blendet die Oberfläche die Funktionen aus (Fehler werden abgefangen).
- Daten: Laut Nutzerin kommt die Hauttemperatur nicht in der App an (`skin_temp_delta` leer). Bitte in `garmin-sync` prüfen. Die Readiness-Seite zeigt solange „Hauttemperatur kommt noch nicht von Garmin an“.
- Daten: Teil B des Konzepts `docs/konzept-korridore-alltagslast.md` (Migration und `garmin-sync` für die Alltagslast). Freigegeben am 22.11.
- Daten: Die Readiness der Uhr (`supabase/functions/watch/target.ts`) nutzt noch nur den Luteal-Bereich. Die App misst jetzt je Zyklusphase, Schlaf zählt auch als zyklusabhängig, und Krankheitstage zählen nicht. Bitte angleichen, damit Uhr und App dasselbe zeigen.

## Fallstricke
- Bildschirmfotos mit Beispieldaten am Computer: Bau mit `NEXT_PUBLIC_SUPABASE_URL=https://beispiel.supabase.co`, Sitzung als `sb-beispiel-auth-token` in localStorage, REST-Anfragen abfangen (Filter `eq/gte/lte/not.is.null`). Breiten 390, 1024, 1440 prüfen.
- Abstände zwischen Abschnitten kommen aus `.app-content > * + *` (früher `.shell > * + *`). Inhalte in `TwoCol` haben eigene Abstände.
- Bildschirmfotos mit Beispieldaten: Skript-Muster siehe PR #76 (Supabase-Anfragen abfangen, Sitzung und PIN in localStorage/sessionStorage setzen, Filter `eq/gte/lt` nachbauen).
- Bildschirmfotos ohne echte Daten: mit `NEXT_PUBLIC_SUPABASE_URL=https://beispiel.supabase.co` bauen und die Anfragen in Playwright abfangen (Beispieldaten kennzeichnen). Vorher alte `next-server`-Prozesse beenden, sonst liefert ein alter Server veraltete Dateien.
- Vor jedem Umbau eines Bildschirms den Prompt in `docs/prompt-designkonzept.md` befolgen.
- Keine festen Farbwerte in Komponenten, nur Variablen aus `app/globals.css`.

## Erledigt seit letzter Übergabe
- Symptome von gestern (24.11.): `symptomBasis` in `lib/insights.ts` (heute voll, sonst gestern halb, nach Antwort im Check-in nur heute), genutzt in Readiness-Faktor, `throttleFor` (`lib/cycle.ts`) und `signHint` (`lib/anzeichen.ts`). Frage im Check-in: `components/tagebuch/YesterdaySymptoms.tsx` in `CheckinCard`, lädt das Tagebuch danach neu. Migration `20261128090000_symptome_bestaetigt` (Rolle Daten, mit Freigabe).
- PR #115 (24.11.): Coach-Knopf blendet beim Scrollen nach unten aus (`useHideOnScrollDown` in `CoachButton.tsx`, `.coach-fab[data-hidden]`), weil er „Ändern“ der Wochenvorlage verdeckte.
- PR #92: Schmerzwerte einer Verletzung im Bearbeiten-Bogen ändern, entfernen, nachtragen (`editPains`, gespeichert mit „Speichern“). Wadenzucken im Tagebuch: Tag (`DayPick`) und Uhrzeit änderbar; Uhrzeit vor 4 Uhr liegt am Kalendertag danach, zählt zum gewählten Abend.
- PR #86 gemergt, Migration grün, von der Nutzerin in der App getestet (23. Nov.): Coach-Chats. Tabelle `coach_chats`, `coach_messages.chat_id` (on delete cascade). Funktion `coach` nimmt `chat_id`, legt neuen Chat erst nach der Antwort an, Verlauf nur aus dem Chat, gibt `chat_id` zurück; ohne Tabelle alter Verlauf. `CoachView`: Leiste Verlauf/Neuer Chat, Liste nach Heute/Gestern/Diese Woche/Älter, Löschen mit Rückfrage, nach 6 Stunden neuer Chat. Backup enthält `coach_chats` vor `coach_messages`.
- PR #85 gemergt: Coach-Antworten nicht mehr abgeschnitten, Werte von heute, kleiner Senden-Knopf.
- (PR #85) Coach-Fehler behoben (Zweig `claude/blissful-darwin-ww6tm7`): Antworten brachen ab, weil das Nachdenken des Modells zu `max_tokens` 900 zählte (jetzt 6000, effort low, abgeschnittene Antworten werden nicht gespeichert). Zusammenfassung enthält jetzt die Werte von heute und wird vor jeder Frage erneuert, wenn sie älter als 2 Minuten ist. Antworten mit fett und Listen, Senden als runder Pfeil-Knopf. Ändert auch `supabase/functions/coach` (DA-Bereich), daher Merge erst nach Freigabe.
- PR #72 gemergt: Farbsystem „Nacht“ (immer dunkel, schmale Ringe, Energie Sage hell) und Konzept Heute als Einstiegsseite (nur Doku)
- PR #65 gemergt: Korridore Schritt 3, Alltagslast in der Anzeige
- Aufräumen abgeschlossen (`docs/aufraeumen-vorschlag.md`): PR #62 Tagebuch und Zyklus (Hitzewallungen neben Symptomen, Verlauf 4 Wochen eingeklappt, Perioden nachtragen auf Zyklus).
- Aufräumen 1–3 gemergt: PR #56 Heute (5 Karten, Check-in ins Tagebuch), #57 Training (Reiter Auswertung, `/tagesziel` leitet weiter), #59 Einstellungen (nur Einrichtung)
- PR #60 gemergt: Korridore Schritt 1
- PR #50: Design-Konzept „dunkel 2“
- PR #51: Sperrbildschirm, Sport-Icons, Coach-Symbol, Gesundheit mit Überblick, App-Symbol Zen-Ring

## Krafttraining: dunkler Hintergrund, Muskelbelastung, Rückgängig (4.12., Entwurfs-PR, Konzept `/mnt/project-files/krafttraining-logging-neu/konzept.md`)
- `/training/kraft*`: kein Wetterhimmel mehr (`Himmel.tsx`), dunkler Hintergrund mit vollen Karten, besser lesbar im Studio.
- Muskeln: `lib/muskeln.ts` (wirksame Sätze je Muskel, Erholung 24–72 h als Schätzung, nur aus dem Log, keine Migration), `kraft/MuskelKarte.tsx` (Körperkarte Vorne/Hinten im Stil der weiblichen Silhouette, Slate-Blau, heller = mehr). Abschluss der Einheit zeigt Karte mit Sätzen und Erholungszeit; Training › Insights zeigt 7 Tage Belastung und „bereit in X h“ (`MuskelInsights.tsx`). Ohne Prozent, ohne Hinweis in Heute (Entscheidung der Nutzerin).
- Laufende Einheit: „letztes Mal“ je Satz, „− Satz“ mit Rückgängig (6 s).
- Offen (Migration nötig, wartet auf Freigabe): Satztypen/Aufwärmsätze, Notiz je Übung, Nebenmuskeln je Übung (heute: erster Eintrag Haupt, weitere halb), Bearbeiten beendeter Einheiten.
- Nicht auf dem iPhone geprüft, nur `tsc`, `npm run build`.

## Krafttraining: Satztypen, Aufwärmen, Notiz, Bearbeiten (4.12., Entwurfs-PR, freigegeben)
- Migration `20261212090000_kraft_satztyp` (nur Spalte `workout_sets.set_type`). Ohne sie speichern Sätze ohne Typ (Fallback in `speichereSatz`).
- Satznummer antippen: Arbeitssatz, Aufwärmen (A), Versagen (V), Drop (D). Aufwärm- und Drop-Sätze starten keine Pause; Aufwärmsätze zählen nicht in Volumen, „letztes Mal“, Vorschlag und Muskelbelastung. „Aufwärmen“-Knopf legt 50 % × 8 und 75 % × 5 an (nur vor dem ersten abgehakten Satz).
- Notiz je Übung steht in der Bibliothek (`exercises.note`) und erscheint oben in der Einheit.
- Beendete Einheit: „Bearbeiten“ in der Liste (`kraft/Nachbearbeiten.tsx`), speichert sofort, Garmin-Verknüpfung bleibt.
- Nicht auf dem iPhone geprüft, nur `tsc`, `npm run build`.


## Trainingsseite neu (11.12., Entwurfs-PR #294, Konzept im Projektordner trainingsseite-neu/)
- Training › Übersicht: `HeuteKarte` (geplant: Starten/Erledigt, Verschieben im Planen-Blatt, ⋯ Auslassen/Löschen, Körperfigur `MiniKoerper` aus den Muskeln der verknüpften Vorlage; erledigt mit Garmin-Zeile; leer: Einplanen/Eintragen), Wochenstreifen (Tipp öffnet das Tagesblatt als Blatt, `CalendarSection onTag`), Aktionszeilen, „Zuletzt“ (`AlleAktivitaeten kurz`), Sportarten ohne Zielstände. Verhältnis (`RatioCard`) steht jetzt in der Auswertung.
- Mehrere Einheiten je Tag und Sportart: Migration `20261215090000_planned_sessions_mehrfach` entfernt `unique (user_id, day, sport, source)`. `zeilenSpeichern` (`lib/trainingsplan.ts`) legt fehlende Zeilen selbst an statt `upsert onConflict`, Sicherung (`lib/backup.ts`) nutzt `id`. Eine Garmin-Aktivität erfüllt höchstens eine geplante Einheit derselben Sportart.
- Karate: „Erledigt“ abhaken, keine Grundschule öffnen (Entscheidung Nutzerin).
- Offen: Coach-Satz auf der leeren Heute-Karte, Einheiten per Ziehen auf andere Tage, `TodayPlan` (Heute) kennt Mehrfach-Garmin-Zuordnung noch nicht. Nicht auf dem iPhone geprüft, nur `tsc` und `npm run build`.

## Kombi-Übungen (11.12., Entwurfs-PR, Migration wartet auf Freigabe)
- Eigene Übung › „Kombi“: Technik der Grundschule + Gerät, Name und Muskeln vorbelegt (`UebungenView`, Fokus → Muskeln). Spalte `exercises.technik` (Migration 20261216090000, ohne sie geht alles andere weiter). `LiveEinheit.kombiZaehlen`: abgehakte Sätze zählen Wiederholungen in `karate_uebung`. Konzept: `kombi-uebungen/` im Projektordner. Nicht auf dem iPhone geprüft.
