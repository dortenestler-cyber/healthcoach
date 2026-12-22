# Aufgaben für dich

Was du selbst erledigen musst, meist in Supabase oder auf GitHub. Claude trägt hier neue Aufgaben ein, sobald ein Pull Request etwas von dir braucht, und hakt ab, was erledigt ist.
Projekt in Supabase: `fkvhuxjsdvssmupewwgl` (Region EU, Irland `eu-west-1`).

Migrationen laufen ab jetzt automatisch: Nach dem Merge eines Pull Requests führt GitHub neue Dateien aus `supabase/migrations` in der Datenbank aus (Workflow „Supabase-Migrationen ausführen“). Pull Requests mit Migrationen merged du selbst, dein Merge ist die Freigabe.

## Jetzt
- [ ] Journal: „Nein“ speichern (22.12., Entwurfs-PR [DA], enthält die Migration `20261222090000_journal_habit_answers`: nur eine NEUE Spalte `habit_answers` mit Standard `{}` in `diary_entries`, nichts Bestehendes ändert sich): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Sichtbar wird es erst mit der Journal-Seite (Paket 2).
- [ ] Kalender-Abo für geplante Trainings und erwartete Periode (7.12./18.12., PR 289, keine Migration, neue Funktion `kalender`, keine neuen Secrets): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Funktionen hochladen“ prüfen. Dann Einstellungen › Kalender: Adresse erzeugen, „Im Kalender abonnieren“ auf dem iPhone antippen.
- [ ] Kalender neu (14.12., Entwurfs-PR #312, enthält die Migration `20261219090000_kalender_termine`: nur eine NEUE Tabelle `kalender_termine`, nichts Bestehendes): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher geht der Kalender, nur „Termin hinzufügen“ speichert nicht. Auf dem iPhone ausprobieren: Tag lang drücken (Einheit verschieben), Termin anlegen, „Als Nächstes“, Hinweise. Die erwartete Periode steht im Kalender-Abo (PR 289).
- [ ] Coach mit Gedächtnis (13.12., Entwurfs-PR, enthält die Migration `20261218090000_coach_gedaechtnis`: NEUE Tabelle `coach_gedaechtnis` und eine NEUE Spalte `reaktion` in `coach_hinweise`, nichts Bestehendes ändert sich; ändert die Funktion `coach`: ein Absatz im Systemtext zu „Auffällig heute“ und „Gedächtnis“, keine neuen Secrets): PR mergen (dein Merge ist die Freigabe), danach Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen. Vorher gehen „Warum?“-Karte und Banner schon (rechnen in der App), nur Gedächtnis, „Merk dir“ und „Stimmt nicht“ speichern nicht. Auf dem iPhone ausprobieren: Alkohol eintragen, am Morgen nach auffälligem Schlaf den Banner „Warum?“, Coach › Gedächtnis.
- [x] Training nachträglich bearbeiten (11.12., PR #300, gemergt, Migration gelaufen, enthält die Migration `20261217090000_workouts_karate`: nur eine NEUE leere Spalte `karate` in `workouts`, keine Daten): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher geht alles außer dem Korrigieren von Karate-Einträgen der Vorlage; solche Einträge werden erst bei Einheiten ab dem Merge gespeichert.
- [ ] Trainingsseite neu (11.12., Entwurfs-PR #294, enthält die Migration `20261215090000_planned_sessions_mehrfach`: entfernt nur die Eindeutigkeit von Tag, Sportart und Herkunft in `planned_sessions`, keine Daten): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher meldet das Planen-Blatt bei einer zweiten Einheit derselben Sportart am Tag einen Fehler. PR 291 (Planen-Blatt) zuerst mergen, dann schrumpft dieser PR.

- [ ] Garmin-Abruf aus anderer Region (7.12., Entwurfs-PR, keine Migration, ändert die Funktion `garmin-sync`): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Funktionen hochladen“ prüfen. Dann in der App Einstellungen › Hilfe bei Fehlern › Prüfen: Bei Fehler 500 läuft jetzt ein „Regionstest“ und nennt die Region, die Garmin annimmt. Diese Region in Supabase › Edge Functions › Secrets als `GARMIN_REGION` eintragen (z. B. `us-east-1`), nichts weiter. Zeitplan und App leiten sich selbst dorthin um.
- [ ] Garmin-Daten über Apple Health und Kurzbefehl (6.12., Entwurfs-PR, enthält die Migration `20261214090000_apple_health`: nur zwei NEUE leere Spalten `apple_at` in `garmin_daily` und `garmin_activities`; neue Funktion `health-import`, geänderte Funktion `garmin-sync`; keine neuen Secrets): PR mergen (dein Merge ist die Freigabe), danach Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen. Dann Einstellungen › Garmin › Apple Health: Schlüssel erzeugen und den Kurzbefehl nach der Anleitung unter „Hilfe bei Fehlern“ bauen. Garmin Connect muss in iPhone-Einstellungen › Health › Datenzugriff alle Kategorien schreiben dürfen. Der bisherige Garmin-Abruf läuft weiter.
- [ ] Maschinen und Kabelzug in der Übungsbibliothek (4.12., Entwurfs-PR, enthält die Migration `20261213090000_exercises_kabel`: ändert nur die Prüfregel der Spalte `equipment`, damit „Kabel“ erlaubt ist, keine Daten): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher gehen Favorit, Ausblenden und eigene Übungen mit Gerät „Kabel“ nicht; Ansehen, Auswählen und Loggen gehen schon.
- [ ] Krafttraining: Satztypen, Aufwärmen, Notiz, Bearbeiten (4.12., enthält die Migration `20261212090000_kraft_satztyp`: nur eine NEUE Spalte `set_type` mit Standard „normal“ in `workout_sets`, nichts Bestehendes ändert sich): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher speichern Aufwärm-, Versagens- und Drop-Sätze ohne Typ. Auf dem iPhone ausprobieren: Satznummer antippen, „Aufwärmen“, Notiz, „Bearbeiten“ an einer beendeten Einheit.
- [ ] Karate-Grundschule (4.12., Entwurfs-PR, enthält die Migration `20261209090000_karate_grundschule`: nur eine NEUE Tabelle `karate_uebung`, nichts Bestehendes wird geändert): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Auf dem iPhone die Figuren prüfen und Korrekturen an den Posen melden. Vorher gehen Ansehen und Stufen, nur das Zählen speichert nicht.
- [x] Krafttraining loggen (4.12., Entwurfs-PR, enthält die Migration `20261208090000_krafttraining_log`: nur vier NEUE Tabellen `exercises`, `workout_templates`, `workouts`, `workout_sets`, nichts Bestehendes wird geändert oder gelöscht): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher zeigt `/training/kraft` den Hinweis, dass die Tabellen fehlen. Enthält auch eine geänderte Funktion `coach` (neuer Modus für Screenshots): nach dem Merge Lauf „Supabase-Funktionen hochladen“ prüfen, vorher meldet „Plan aus Screenshots übernehmen“ einen Fehler. Auf dem iPhone ausprobieren: Einheit starten, Satz abhaken, Pause-Ton, Beenden, Garmin-Verknüpfung am nächsten Tag · erledigt am 4.12.: PR 267 gemergt, Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ erfolgreich
- [ ] Medikamente & Supplements in den Einstellungen (3.12., enthält die Migration `20261207090000_medikamente_pause_wochentage`: zwei neue Spalten `weekdays` und `paused_until`): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher gehen Speichern mit Wochentagen und Pausieren nicht.
- [ ] Paket E (Einträge schlanker, Coach-Trainingsplan, Entwurfs-PR): ändert die Coach-Funktion (neuer Modus „plan“), keine Migration. PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Funktionen hochladen“ prüfen. Vorher meldet „Plan vorschlagen“ einen Fehler, weil die alte Funktion keinen Plan liefert.
- [ ] Uhr-Fassung der Rosette (Zifferblatt, Entwurfs-PR, keine Migration): PR mergen (dein Merge ist die Freigabe), danach Läufe „Supabase-Funktionen hochladen“ (neues Feld `rosette` in `watch`) und „Uhr-App bauen“ prüfen. Dann `HealthCoachFace.iq` aus dem Paket `upload-zifferblatt` im Garmin-Entwicklerportal hochladen (Store-Icon, 6 Screenshots und Beschreibung liegen dabei), in Garmin Connect den Schalter „Zyklus-Rosette am Rand“ einschalten und an der Uhr prüfen, ob Striche und Strich-Anzeigen links sich stören. Das Zifferblatt konnte hier nicht kompiliert werden, ob es baut, zeigt der Lauf.
- [ ] Paket C (Einträge schlanker, PR #211, enthält die Migration `20261206090000_planned_sessions_sport_label`: neue leere Spalte für eigene Sportnamen): PR mergen (dein Merge ist die Freigabe), danach Lauf „Supabase-Migrationen ausführen“ prüfen. Vorher speichert die App eigene Sportnamen noch ohne Namen als „Sonstiges“.
- [ ] Samstags-Saunahinweis (29.11., enthält die Migration `20261204090000_saunahinweis`): PR mergen (dein Merge ist die Freigabe), danach Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen. Der Hinweis kommt samstags ab 10 Uhr, abschaltbar unter Einstellungen › Mitteilungen › Saunahinweis
- [ ] Coach-Bewertung nach dem Training (29.11., keine Migration): PR mergen, danach Lauf „Supabase-Funktionen hochladen“ prüfen (Funktion `push`). Beim nächsten Training sollte die Mitteilung Zonen, Nutzen, Fitness und Form nennen
- [ ] Push-Ausbau (4.12., enthält die Migration `20261210090000_push_pause_warnungen`: drei Schalter, Tabelle `push_geplant`, Zeitplan alle 10 Sekunden; ändert die Funktion `push`): PR mergen (dein Merge ist die Freigabe), danach Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen. Dann im Krafttraining einen Satz abhaken: kommt „Pause vorbei“ zur Endzeit? Keine neuen Secrets
- [ ] Belastungsskala neu (100 % = 200 Last, Alltag 60 %): PR nach deiner Freigabe mergen, danach Lauf „Supabase-Funktionen hochladen“ prüfen (Coach, Uhr, Nachrichten)

### Getränke im Zifferblatt und neue Uhr-App-Kennung (28.11.)
Ändert die Funktion `watch` (Kurzübersicht um `water`, `waterGoal`), Zifferblatt und Uhr-App, keine Migration. Dein Merge ist die Freigabe. Die Uhr-App hat eine neue Kennung und heißt „Health Coach Uhr“, weil Garmin die alte nach dem Löschen nicht freigibt.
- [ ] PR mergen, danach Lauf „Supabase-Funktionen hochladen“ prüfen
- [ ] Artifact `upload-uhr-app` als **neue** App hochladen (Name „Health Coach Uhr“), alte Uhr-App auf der Uhr deinstallieren, neue installieren und den Uhr-Schlüssel neu eintragen
- [ ] Artifact `upload-zifferblatt` als neue Version des Zifferblatts hochladen. In den Zifferblatt-Einstellungen ein Feld auf „Getränke (Liter)“ oder eine Strich-Anzeige auf „Getränke-Ziel“ stellen

### Kaffee und Tee zählen zum Wasserziel (28.11.)
Ändert App, Funktion `watch` und Uhr-App, keine Migration. Dein Merge ist die Freigabe.
- [ ] PR mergen, danach Lauf „Supabase-Funktionen hochladen“ prüfen
- [ ] Neues Paket `upload-uhr-app` ins Garmin-Portal laden (Glas zeigt die angerechnete Flüssigkeit). Bis dahin zeigt die alte Uhr-App nur Wasser
- [ ] Einstellungen › Prozentwerte für Kaffee, Tee, Alkohol prüfen (Schätzungen: 80 %, 90 %, 0 %)

### Uhr-App überarbeitet und Getränke loggen (PR #198, 28.11.)
Enthält die Migration `supabase/migrations/20261203090000_getraenke.sql` (Tabelle `drink_log`, Haken aus dem Log, Schalter für die Trinkerinnerung) und geänderte Funktionen `watch` und `push`. Dein Merge ist die Freigabe.
- [ ] PR #198 mergen, wenn der Lauf „Uhr-App bauen“ im PR grün ist
- [ ] Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen
- [ ] Actions › „Uhr-App bauen“ (Lauf auf `main`) › Artifact `upload-uhr-app` laden, `HealthCoach.iq` im Garmin-Entwicklerportal hochladen, Screenshots und Text ersetzen, nach der Freigabe auf der Uhr aktualisieren
- [ ] Auf der Uhr: Getränk eintragen, erscheint es im Tagebuch? Bei Kaffee nach 14 Uhr: ist die Gewohnheit „Koffein nach 14 Uhr“ gesetzt?
- [ ] Wasserziel prüfen (Einstellungen), Trinkerinnerung am Nachmittag testen
- [ ] Bufori-Einnahmen gibt es auf der Uhr nicht mehr: bei Bedarf Bescheid geben

### Infektverdacht empfindlicher (Prüfaudit Stufe 3, 27.11.)
Ändert die App und die Uhr-Funktion `watch`, keine Migration. Dein Merge ist die Freigabe, danach läuft „Supabase-Funktionen hochladen“.
- [ ] PR mergen
- [ ] Schau auf 1.–4. und 14. November: Warst du dort angeschlagen? Wenn nicht, ist der Schwellenwert zu empfindlich, Claude Bescheid geben
- [ ] Welche Tage hat dir die Belastung („hart“) falsch angezeigt? Claude Bescheid geben, dann wird sie angepasst

### Prüfaudit: offene Empfehlungen und Uhr (PR #190, 26.11.)
Enthält die Migration `supabase/migrations/20261201090000_trainingseffekt.sql` (Garmins Trainingseffekt je Einheit) und geänderte Funktionen `watch`, `push` und `garmin-sync`. Dein Merge ist die Freigabe.
- [x] PR #190 gemergt (26.11.)
- [x] Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ grün (geprüft von Claude)
- [ ] Nach dem nächsten Training: zeigt die Einheit eine Kachel „Trainingseffekt“? Wenn nicht, liefert Garmin den Wert nicht, Claude Bescheid geben

### Zifferblatt Datenraster: Layout A und C (PR #188, 26.11.)
Nur das Zifferblatt, keine Datenbank. Das Upload-Paket baut der Lauf „Uhr-App bauen“.
- [x] PR #188 mergen (gemergt 26.11.)
- [ ] Nach dem Merge: Actions › „Uhr-App bauen“ (Lauf auf `main`) › Artifact `upload-zifferblatt` herunterladen
- [ ] Im Garmin-Entwicklerportal (apps.garmin.com/developer/upload) `HealthCoachFace.iq` als neue Version hochladen, Screenshots und Text aus `beschreibung.md` ersetzen
- [ ] Beim Update fragt die Uhr nach der neuen Berechtigung „Position“ (für die Sonnenzeiten): zulassen
- [ ] In Garmin Connect › Zifferblatt › Einstellungen: Layout wählen. Die Felder heißen neu (oben, Mitte, unten) und stehen wieder auf Standard; eigene Belegung bitte neu einstellen
- [ ] Prüfen: erscheinen Sonnenauf- und -untergang? Falls nicht, unter „Ort für Sonnenzeiten“ Breite und Länge eintragen (z. B. 52,52 und 13,40) und Claude Bescheid geben
- [ ] Layout C: stehen die Randwerte schräg und gut lesbar? Claude Bescheid geben

### Tagesabschluss am Abend (PR #180, 25.11.)
Enthält die Migration `supabase/migrations/20261130110000_tagesabschluss.sql` (Schalter und Uhrzeit für den Abend, voller Garmin-Abruf um 19:37, 20:37 und 21:37 Uhr). Dein Merge ist die Freigabe.
- [x] PR #180 gemergt (25. Nov.), Migration und Hochladen grün (geprüft von Claude)
- [ ] Heute oder morgen Abend: kommt der Tagesabschluss um 21 Uhr, und öffnet er die Karte im Tagebuch?

### Tagesstart und Mitteilung nach dem Training (PR #179, 25.11.)
Enthält die Migration `supabase/migrations/20261130100000_tagesstart_training.sql` (Schalter für Mitteilungen, Merker je Einheit, Abruf tagsüber alle 15 Minuten von 6 bis 22 Uhr). Dein Merge ist die Freigabe.
- [x] PR #179 gemergt (25. Nov.), Migration und Hochladen grün (geprüft von Claude)
- [ ] In der App unter Einstellungen › Mitteilungen die neuen Schalter ansehen
- [ ] Nächstes Training: kommt die Mitteilung etwa 5–20 Minuten nach dem Ende? Claude Bescheid geben
- [ ] Nächster Morgen: kommt der Tagesstart zur eingestellten Uhrzeit?

### Abschnitte aus dem Puls (PR #176, 25.11.)
Enthält die Migration `supabase/migrations/20261130090000_abschnitte.sql` (Spalten `hr_fine`, `garmin_sets`, `segment_count` an den Garmin-Aktivitäten) und eine Änderung an `garmin-sync`. Dein Merge ist die Freigabe.
- [x] PR #176 gemergt (25. Nov.), Migration grün (geprüft von Claude)
- [ ] Danach einmal synchronisieren, eine Boulder- oder Kettlebell-Einheit öffnen und die Zahl bestätigen oder korrigieren
- [ ] Kommt dort „Der Puls in Sekunden kommt mit dem nächsten Abruf“ auch nach dem Abruf, Claude Bescheid sagen (dann liefert Garmin den Detailpfad nicht)

### Karate-Prüfungsprogramm (PR #143, 25.11.)
Enthält die Migration `supabase/migrations/20261129090000_karate_pruefungen.sql` (neue Tabelle `karate_progress`, bei deinen eigenen Punkten Kyu, drei Stufen und die Gruppen Anwendung und Begriffe). Prüfungsprogramm nach DKV Shotokan. Dein Merge ist die Freigabe.
- [x] PR #143 gemergt (25. Nov.), Migration grün (geprüft von Claude)
- [x] Prüfungsordnung festgelegt: DKV Shotokan (25.11.)
- [ ] Optional: Repo auf privat stellen (GitHub › Settings › General › Danger Zone). Der DKV erlaubt Vervielfältigungen nur mit Genehmigung; die App fasst das Programm in eigenen Worten zusammen

### Mehrere Claude-Konten (Regeln, 24.11.)
- [ ] Im zweiten Konto unter claude.ai › Einstellungen › Connectors GitHub verbinden, mit Zugriff auf healthcoach und cashflow-app.
- [ ] Ist es ein anderes GitHub-Konto: in beiden Repos als Collaborator mit Schreibrecht einladen.
- [ ] Im zweiten Konto je Repo eine Umgebung anlegen, gleiche Einstellungen wie im ersten (Umgebungen werden nicht geteilt).
- [ ] Bei Limit: im anderen Konto mit dem Übernahme-Satz aus `docs/konzept-zwei-instanzen.md`, Abschnitt 11 starten.

### Sport und Stress automatisch im Tagebuch (PR #108)
- [x] PR #108 gemergt (23. Nov.), Migration und Upload der Funktion grün (geprüft von Claude). Er enthält die Migration `supabase/migrations/20261127110000_gewohnheiten_auto.sql` (drei Spalten im Tagebuch: von Garmin gesetzt, von dir abgewählt, eigener Eintrag) und eine Änderung an `garmin-sync`. Dein Merge ist die Freigabe
- [x] Claude Bescheid gegeben, Läufe grün
- [ ] Einmal synchronisieren (auf Heute nach unten ziehen). Beim ersten Mal setzt die App Sport und Stress rückwirkend für alle Tage mit Garmin-Daten
- [ ] Im Tagebuch einen Tag mit Training öffnen: „Sport · aus Garmin“ ist ausgewählt. Abwählen und speichern gilt nur für diesen Tag

### Eigene Sportart und Eisprung-Zeichen (PR #106)
- [x] PR #106 gemergt (23. Nov.), Migration grün (geprüft von Claude). Er enthält die Migration `supabase/migrations/20261127100000_sportart_eisprung.sql`: die schon am 23.11. freigegebenen Spalten für die eigene Sportart (`garmin_activities.sport_override`, `sport_label`) und die Eisprung-Zeichen (`diary_entries.ovulation_signs`). Sie fehlten bisher, deshalb kam auf der Einheit-Seite eine Fehlermeldung und die Frage auf Heute sowie die Eisprung-Zeile im Tagebuch blieben ausgeblendet
- [x] Claude Bescheid gegeben, Lauf grün
- [ ] Die Einheit vom 16. November öffnen und Karate wählen

### Training-Insights (PR #101)
- [x] PR #101 gemergt (23. Nov.), Migration und Upload der Funktion grün (geprüft von Claude). Er enthält die Migration `supabase/migrations/20261127090000_training_insights.sql` (drei neue Spalten in `garmin_activities`: Pulszonen, Pulsverlauf, Anstrengung) und eine Änderung an `garmin-sync`. Dein Merge ist die Freigabe, Migration und Upload der Funktion laufen danach automatisch
- [x] Claude Bescheid gegeben, Läufe grün
- [ ] Einmal synchronisieren (auf Heute nach unten ziehen). Danach haben die Einheiten der letzten Tage Pulszonen und Zeitstrahl. Für ältere Einheiten im Verlauf „Ein Jahr laden“ antippen
- [ ] Auf Training eine Aktivität antippen und die Einheit-Seite ansehen, dort die Anstrengung 1–10 eintragen. Unter Training › Insights Verlauf und Muster ansehen

### Coach mit Verlauf vergangener Chats (PR #86)
- [x] PR #86 gemergt (23. Nov.), Migration und Upload der Funktion grün (geprüft von Claude). Er enthält die Migration `supabase/migrations/20261126090000_coach_chats.sql` (neue Tabelle `coach_chats`). Deine bisherigen Coach-Nachrichten landen dabei im Chat „Frühere Fragen“
- [ ] Im Coach auf **Verlauf** tippen: Die Liste zeigt deine Chats nach Tagen. Mit **Neuer Chat** beginnt ein leerer Chat, nach 6 Stunden ohne Nachricht passiert das von selbst
- [x] Claude Bescheid gegeben, Läufe grün

### Wadenzucken und Wadenkrämpfe erfassen (PR #49)
- [x] PR #49 gemergt (22. Nov.), Migration grün (geprüft von Claude). Er enthält die Migration `supabase/migrations/20261123110000_muskeln.sql` (neue Tabelle `muscle_events`). Dein Merge ist die Freigabe, danach legt GitHub die Tabelle automatisch an (das Secret `SUPABASE_DB_URL` ist eingerichtet)
- [ ] Magnesium unter **Gesundheit › Medikamente** als Supplement eintragen (falls noch nicht geschehen) und täglich abhaken, damit die spätere Auswertung Tage mit und ohne Einnahme vergleichen kann
- [ ] Im Tagebuch einen Testeintrag machen und wieder löschen
- [ ] Unter **Gesundheit › Körper** (Karte Waden) und auf **Zyklus** nachsehen, ob die Karten erscheinen. Muster zeigt die App erst ab 8 Tagen mit Zucken oder Krampf

### 1. Migrationen automatisch ausführen lassen (PR #48)
- [x] Datenbank-Passwort bereitlegen: In Supabase unter **Project Settings → Database** steht, wie du es neu setzen kannst, falls du es nicht mehr weißt
- [x] In Supabase oben auf **Connect** tippen, **Session pooler** wählen und die Verbindungs-Adresse kopieren. Darin `[YOUR-PASSWORD]` durch das Passwort ersetzen
- [x] Auf GitHub unter **Settings → Secrets and variables → Actions** das Secret `SUPABASE_DB_URL` mit dieser Adresse anlegen
- [x] PR #48 ansehen und mergen. Danach läuft der Workflow „Supabase-Migrationen ausführen“ zum ersten Mal. Er führt alle Migrationen einmal aus, auch die alten. Das schadet nicht, weil jede mehrfach laufen darf. Damit sind auch `coach_kosten`, `push`, `schlafphasen` und `energie_tag` erledigt
- [x] Claude Bescheid geben, dann prüft Claude, ob der Lauf grün ist (22. Nov.: beide Läufe grün, alle 17 Migrationen ausgeführt)

### 2. Funktionen hochladen
Der automatische Upload nach PR #33 ist gescheitert (GitHub hatte zu viele Anfragen). Das ist inzwischen behoben, muss aber einmal von Hand angestoßen werden:
- [x] Upload angestoßen (Claude, 22. Nov.). Nach dem Merge von PR #38 lief er ohnehin noch einmal.
- [x] Beide Läufe sind grün (geprüft von Claude): `coach`, `garmin-sync`, `push` und `watch` sind aktuell.

### 3. Secrets für Push-Mitteilungen
In Supabase unter **Edge Functions → Secrets** anlegen:
- [x] `VAPID_PUBLIC_KEY` und `VAPID_PRIVATE_KEY` angelegt (23. Nov., von Claude erzeugt)
- [x] `VAPID_SUBJECT` angelegt (23. Nov.)
- [x] `PUSH_CRON_SECRET` angelegt (23. Nov.)

### 4. Zeitplan für die Check-in-Erinnerung
Den Zeitplan legt die Migration `20261122180000_push_zeitplan.sql` automatisch an (pg_cron und pg_net schaltet sie selbst ein). Es fehlt nur das Passwort im Tresor:
- [x] Eintrag `push_cron_secret` im Tresor angelegt, gleiches Passwort wie `PUSH_CRON_SECRET` (23. Nov.)
- [x] Erinnerung in der App eingeschaltet, Testmitteilung ist angekommen (23. Nov., von dir bestätigt)

### 4b. Morgen-Erinnerung kam am 24. Nov. nicht an
- [x] Prüflauf „Daten prüfen“ ausgewertet (Claude, 24. Nov.): Supabase hat jeden Aufruf des Zeitplans mit „Missing authorization header“ abgelehnt
- [x] Behoben: `push` wird jetzt ohne die Anmeldesperre von Supabase hochgeladen (PR #113), die Funktion prüft selbst
- [x] Zweite Ursache: Der Zeitplan wartete nur 5 Sekunden auf die Funktion. Jetzt 60 Sekunden (Migration `20261128100000_push_zeitplan_wartezeit`, 24. Nov.)
- [ ] Morgen früh: Kommt die Erinnerung um 7:30 Uhr, wenn du noch nicht eingecheckt hast? Claude Bescheid geben

### 5. Heute im neuen Design (PR #38)
- [x] PR #38 ansehen und mergen
- [x] `supabase/migrations/20261122150000_schlafphasen.sql`: ausgeführt
- [x] Upload von `garmin-sync` nach dem Merge ist grün
- [ ] In der App auf Heute **Synchronisieren** tippen. Die Schlafkarte sollte dann Tief, REM, Leicht und Wach zeigen. Wenn nicht, Claude Bescheid geben

### 6. Seite Zyklus und Energie über den Tag (PR #43, enthält PR #42)
- [x] `supabase/migrations/20261122170000_energie_tag.sql`: ausgeführt
- [x] PR #42 und #43 gemergt
- [x] Upload von `garmin-sync` nach dem Merge ist grün (geprüft von Claude)
- [ ] In der App auf Heute **Synchronisieren** tippen. Die Karte „Energie über den Tag“ steht jetzt auf Heute. Steht dort „Body Battery im Tagesverlauf ist bei Garmin nicht abrufbar“, Claude Bescheid geben
- [ ] Die neue Seite **Zyklus** in der Navigation ansehen und sagen, was fehlt oder anders sein soll

### 7. Readiness nach dem persönlichen Bereich (PR #45)
- [x] PR #45 gemergt (22. Nov.), Upload der Funktionen grün (Claude merged ihn nicht selbst, weil er die Uhr-Funktion `watch` ändert). Keine Migration nötig
- [ ] Ein paar Tage beobachten, ob die Readiness-Stufe zu deinem Gefühl passt, und Claude Rückmeldung geben

### 8. Früheres nachtragen
- [ ] Im Tagebuch unten unter **Vergangene Perioden nachtragen** deine früheren Perioden eintragen (die Zyklus-Seite verlinkt dorthin). Je mehr, desto genauer werden Phasen und Vergleiche

### 9. Zyklus aus Garmin und Abruf um 6:15 Uhr (PR #47, ersetzt PR #14)
- [x] PR #47 gemergt (22. Nov.), Migration und Upload von `garmin-sync` grün (geprüft von Claude). Damit liefen die Migration `20261123120000_garmin_zyklus_morgenabruf.sql` (Tabellen, Schlüssel im Vault, Zeitplan, `pg_cron` und `pg_net`) und der Upload von `garmin-sync` automatisch
- [x] PR #14 geschlossen, er ist durch #47 ersetzt
- [x] Morgen-Abruf um 6:15 Uhr klappt (23. Nov., von dir bestätigt, Eintrag in `garmin_sync_runs` ohne Fehler)

### Farb- und Designkonzept „Nacht“ (PR #72, gemergt)
- [x] Ansehen und drei Fragen beantworten (immer dunkel überall, Energie Sage hell, Beere im Rand der Erklärkarte)
- [ ] Nach dem Merge die App auf dem iPhone öffnen: Sie sollte dunkel sein, auch wenn das iPhone auf Hell steht. Ringe schmaler, Readiness-Stufen in vier Grüntönen. Falls die Statusleiste oben falsch aussieht: App vom Home-Bildschirm entfernen und neu hinzufügen (iOS merkt sich die alte Einstellung)

### Vercel baut nur `main`
- [ ] PR #77 ist nicht auf Vercel angekommen: In Vercel › healthcoach › „…“ › **Create Deployment** mit Branch `main` starten (bei „Resource is limited“ die genannte Zeit abwarten)
- [ ] Nach dem nächsten Merge prüfen: Unter Deployments erscheint ein neuer „Production“-Eintrag. Arbeitszweige von Claude erscheinen als „Canceled“/„Ignored“, das ist so gewollt

### Schmerzwerte und Wadenzucken ändern (PR #92)
- [ ] Gesundheit › Krank & verletzt › „Eintrag oder Schmerzwerte ändern“ (auch bei früheren Verletzungen): Schmerzwerte je Tag mit − + ändern, mit ✕ entfernen oder für einen anderen Tag nachtragen, dann Speichern
- [ ] Tagebuch › Wadenzucken und Krämpfe › Ändern: jetzt auch Tag und Uhrzeit. Ein verschobener Eintrag erscheint am neuen Tag

### Sammelliste Runde 2 (Punkte 14–21, PR #83)
- [x] Punkte 14–21 freigegeben, Fragen beantwortet (23.11.)
- [ ] Nach dem Merge ansehen: Verlauf (vier Gruppen, am Computer normale Schriftgröße), Gesundheit › Krank & verletzt (nachtragen, Einträge antippen zum Ändern), Tagebuch › Anzeichen, Heute (Hinweis bei Anzeichen)
- [ ] Teil B der Datenaktualisierung (Abruf alle 2 Stunden vom Server) baut die Daten-Instanz. Der PR enthält eine Migration, die mergst du selbst

### Sammelliste Anpassungen (PR #77)
- [ ] Nach dem Merge: Health Coach vom Home-Bildschirm entfernen und in Safari neu „Zum Home-Bildschirm“ hinzufügen, damit das neue grüne App-Symbol erscheint
- [x] Freigabe der Datenbank-Änderungen für Punkt 6 (eigene Sportart für Garmin-Aktivitäten) und Punkt 10 (Eisprung-Zeichen im Tagebuch), am 23.11. erteilt. Die Daten-Instanz legt die Spalten an; bis dahin sind die Frage zu Garmin-Aktivitäten und die Eisprung-Zeichen ausgeblendet
- [ ] Coach: Das Eingabefeld ist größer und wächst beim Schreiben mit
- [ ] Heute: Sind alle Medikamente abgehakt, steht nur noch eine Zeile da; Tippen klappt auf. Erledigtes Training ebenso
- [ ] Heute: Der Punkt am Zahnrad zeigt, wie alt die Garmin-Daten sind (kein Punkt bis 30 Minuten, grau bis 1 Stunde, Amber danach)
- [ ] Tagebuch: Check-in nach dem Speichern als eine Zeile; neue Zyklus-Symptome unter „Weitere anzeigen“
- [ ] Zyklus: Ring antippen zeigt die Phase mit Datum; der Kalender zeigt die nächsten Perioden (bis 3 Monate vor)
- [ ] Charts: Phasenleiste unter der Zeitachse; Antippen zeigt Datum und Wert
- [ ] Am Computer im Browser öffnen: Seitenleiste links, Coach rechts, keine PIN; nach dem Abmelden steht die E-Mail schon im Feld
- [ ] Auf dem iPad: keine PIN, Seitenleiste mit Symbolen

### Heute als Einstiegsseite (PR #76)
- [x] Entwurf ansehen und die fünf Fragen beantworten
- [ ] Nach dem Merge Heute auf dem iPhone ansehen: Gruß, fünf Ringe (seitlich wischen), Satz zum Tag, vier Kacheln, Heute steht an, Letzte Aktivitäten
- [ ] Einen Ring antippen: Die Detailseite öffnet sich, der Pfeil oben links führt zurück
- [ ] Detailseiten im Whoop-Stil ansehen: Readiness (Faktoren mit Pfeil), Schlaf (drei Stufen je Wert), Stress (Halbbogen, Aufteilung), Energie (Ring und Kurve)
- [ ] Am Seitenanfang nach unten ziehen und loslassen: Garmin wird synchronisiert
- [ ] Mit ‹ einen früheren Tag ansehen, „Zurück zu heute“ führt zurück

### Aufräumen
- [ ] Auf GitHub den Zweig `heute-neu` löschen (versehentlich angelegt, gleicher Inhalt wie PR #38)

### 10. Neues Design „dunkel 2“ (PR #50)
- [ ] Heute, Zyklus und Training in der App ansehen und sagen, was anders sein soll
- [ ] Auf einer Karte „Mehr dazu im Coach“ tippen: Die Frage steht dann vorbereitet im Coach und geht erst nach „Senden“ raus
- [ ] Neue Bildschirme nach `docs/prompt-designkonzept.md` bauen lassen (den Prompt an den Anfang einer neuen Sitzung stellen)

### 11. Atemfrequenz, Stress, Sperrbildschirm, Sport-Icons (PR #51)
Enthält eine Migration und ändert die Funktion `garmin-sync`, deshalb mergst du ihn selbst. Der neue Sperrbildschirm, die Sport-Icons und das neue Coach-Symbol kommen mit demselben Merge.
- [x] PR #51 gemergt. Migration `20261123090000_atem_stress.sql` und Upload von `garmin-sync` grün (geprüft von Claude)
- [x] Synchronisiert: Atemfrequenz und Stress-Aufteilung kommen an (23. Nov., von dir bestätigt). Die Hauttemperatur fehlt, Claude sucht den Grund
- [x] Stressverlauf: Garmin liefert ihn nicht (404), die App erklärt das
- [ ] App einmal sperren lassen (5 Minuten im Hintergrund) und den neuen Sperrbildschirm mit PIN und Face ID ausprobieren

### 12. Gesundheit mit Überblick und Gewohnheiten (auch in PR #51)
- [x] Migration `20261123100000_gewohnheiten.sql` (Sauna-Details) ausgeführt
- [ ] Im Tagebuch bei der nächsten Sauna „Sauna“ antippen und Gänge, Wann und Kältebecken wählen
- [ ] Unter Einstellungen › Gewohnheiten die Liste prüfen und bei Bedarf eigene Gewohnheiten anlegen
- [ ] Nach ein paar Wochen unter Gesundheit › Überblick › Sauna ansehen (Vergleiche erscheinen ab je 5 Nächten mit und ohne)
- [x] Neues App-Symbol (Zen-Ring, dunkel) freigegeben
- [ ] Nach dem Merge die App vom Startbildschirm löschen und über Safari neu hinzufügen, damit iOS das neue Symbol übernimmt

### 13. Zwei Claude-Instanzen (PR #54, Konzept `docs/konzept-zwei-instanzen.md`)
- [ ] Neue Sitzungen mit diesem Satz starten: „Du bist die Rolle **Oberfläche** (oder **Daten**) im Projekt Health Coach. Folge `docs/konzept-zwei-instanzen.md`, Abschnitt 6 „Start“.“
- [ ] Pro Rolle nur eine Sitzung gleichzeitig laufen lassen
- [x] PR #14 geschlossen (ersetzt durch PR #47)

### 14. Belastung aus dem Alltag, Daten (PR #63, DA)
Enthält eine Migration und ändert die Funktion `garmin-sync`, deshalb mergst du ihn selbst. In der App ist noch nichts zu sehen, die Anzeige baut danach die Rolle Oberfläche.
- [x] PR #63 gemergt (22. Nov.), Migration `20261124090000_alltagslast.sql` und Upload von `garmin-sync` grün (geprüft von Claude)
- [x] Synchronisiert (22. Nov.). Geprüft von Claude: Der Tagespuls kommt an, 21 Tage sind berechnet, persönlicher Faktor aus 6 Trainings
- [x] PR #68 gemergt und synchronisiert. Ergebnis: 39 Tage berechnet. Schrittverlauf und Stress je Tag gibt es bei Garmin unter dieser Adresse nicht (404), eine aktive Zeit liefert Garmin nicht
- [x] PR #69 gemergt und synchronisiert. Ergebnis: 57 Tage berechnet, aktive Kalorien kommen an. Den Schrittverlauf gibt Garmin auch mit Profilnamen nicht heraus, Bewegung im Alltag erkennt die App also nur am Puls
- [x] Entschieden (22. Nov.): Zone 1 zählt ab 10 Minuten am Stück, Readiness der Uhr wie in der App, Stresskurve reparieren
- [x] PR #70 gemergt und synchronisiert (22. Nov.), Upload grün. 21 Tage schon mit der neuen Regel berechnet, die übrigen 36 folgen mit den nächsten Abrufen. Die Stresskurve gibt Garmin auch unter der zweiten Adresse nicht heraus (404)
- [x] Readiness auf der Uhr passt zur App (23. Nov., von dir bestätigt)
- [x] PR #73 gemergt (23. Nov.), Upload grün
- [ ] Nichts weiter tun: Jeder Abruf füllt bis zu 21 ältere Tage nach, nach etwa einer Woche Morgen-Abrufen sind die letzten 90 Tage berechnet

### 15. Schlafphasen mit Uhrzeit und Hauttemperatur, Daten (PR #84, DA)
Enthält eine Migration und ändert die Funktion `garmin-sync`, deshalb mergst du ihn selbst. In der App ist noch nichts Neues zu sehen, die Zeitachse baut danach die Rolle Oberfläche.
- [x] PR #84 gemergt und synchronisiert (23. Nov.), Migration und Upload grün. Ergebnis: Garmin gibt einzelne Nächte unter den bekannten Adressen nicht heraus (404)
- [x] PR #87 gemergt und synchronisiert (23. Nov.). Ergebnis: Garmin liefert über diese Schnittstelle weder Hauttemperatur noch Schlafphasen mit Uhrzeit, nur Summen und die Anzahl der Wachphasen

### 16. Wachphasen und Sauerstoff im Schlaf, Temperatur entfernt, Daten (PR #90, DA)
Enthält eine Migration und ändert die Funktionen `garmin-sync` und `watch`, deshalb mergst du ihn selbst.
- [x] PR #90 gemergt (23. Nov.), Migration und Upload grün (geprüft von Claude)
- [x] Synchronisiert. Geprüft von Claude: Wachphasen und Sauerstoff kommen an (3 Nächte aus dem Abrufzeitraum, jede neue Nacht kommt automatisch dazu)
- [ ] Falls auf dem Zifferblatt ein Feld „Hauttemperatur“ gewählt war: Es bleibt jetzt leer. In Garmin Connect unter den Einstellungen des Zifferblatts einen anderen Wert wählen
- [ ] Die Anzeige der Temperatur in der App entfernt die Rolle Oberfläche in einer eigenen Sitzung, die Bitte steht in ihrer Übergabe

### 17. Glance und Zifferblatt der Uhr (PR #93, DA)
Ändert die Funktion `watch`, deshalb mergst du ihn selbst.
- [x] Konzept angesehen (https://claude.ai/artifact/QT4fgePZ9sizxoYyygED86), entschieden: Layouts 15, 17, 19, 20 kommen dazu (23. Nov.)
- [x] Entschieden: Farbmodus (Einfarbig, Bedeutung, Nacht) ersetzt die 9 Farbregler (23. Nov.)
- [x] PR #93 gemergt (23. Nov.)
- [ ] Uhr-App neu installieren und den Glance prüfen
- [x] PR #96 gemergt (23. Nov.)
- [ ] PR mit den Upload-Paketen mergen (nur Bilder, Texte und der Lauf, keine Funktion)
- [ ] Upload-Pakete holen: GitHub › Actions › „Uhr-App bauen“ › letzter Lauf auf `main` › Artifacts „upload-zifferblatt“ und „upload-uhr-app“ herunterladen und entpacken
- [ ] Im Garmin-Entwicklerportal (apps.garmin.com/developer/upload) je App die `.iq`-Datei hochladen, dann Store-Icon, Screenshots und Texte aus `beschreibung.md` übernehmen
- [ ] Nach der Freigabe durch Garmin auf der Uhr aktualisieren. Garmin fragt beim Zifferblatt einmal nach dem Zugriff auf dein Profil (für „Nacht automatisch“)
- [ ] In Garmin Connect beim Zifferblatt „Layout“ und „Farbmodus“ wählen. Vorher gewählte Farben gehen dabei verloren, das ist gewollt

### Temperatur entfernt, Wachphasen und Sauerstoff (PR #97, OF)
- [ ] Nach dem Merge: Heute › Schlaf ansehen, dort steht die Karte „Wach und Sauerstoff in der Nacht“ (ab der ersten Nacht mit Werten)
- [ ] Prüfen, dass nirgends mehr Hauttemperatur auftaucht (Verlauf, Zyklus, Gewohnheiten, Readiness)

### 18. Uhr-App stürzt nach neuem Uhr-Schlüssel ab (DA)
- [ ] Nach dem Merge im Lauf „Uhr-App bauen“ das Paket `upload-uhr-app` laden, `HealthCoach.iq` im Garmin-Entwicklerportal hochladen und nach der Freigabe auf der Uhr aktualisieren. Statt abzustürzen zeigt die App jetzt den Grund an („FEHLER AUF DER UHR …“). Bitte den Text melden, falls er erscheint

### 19. Uhr-App zeigt Fehler beim Laden (DA)
- [ ] Nach dem Merge `upload-uhr-app` neu hochladen. Die Uhr zeigt dann den echten Fehlercode („FEHLER −300“ usw.), vorher war „Zeitüberschreitung“ auch für „Antwort unlesbar“ beschriftet. Bitte Foto schicken, falls der Fehler bleibt

### 20. Coach-Hinweise speichern und zeigen (DA)
- [ ] PR #208 mergen, danach Lauf „Supabase-Migrationen ausführen“ (Tabelle `coach_hinweise`) und „Supabase-Funktionen hochladen“. Erst dann stehen Hinweise auf Heute und in Gesundheit

## Erledigt
- [x] PR #33 gemergt (Einstellungen, Backup, Push)
- [x] PR #34, #35, #36, #37 gemergt (Konzept, `CLAUDE.md`, Fundament, Merge-Regel)
- [x] PR #38 bis #44 gemergt (Heute, Verlauf, Training, Gesundheit, Zyklus, Einnahmen, Nachtragen)

### Training im Kalender erfassen (24.11.)
- [x] PR #130 mergen (enthält die Migration `20261128110000_training_erfassen`: Dauer und Anstrengung, löscht offene Vorlage-Einheiten). Danach Claude Bescheid geben, Claude prüft den Lauf „Migrationen“. (24.11.: gemergt, Lauf grün)
- [ ] Getränke mittags: Migration `20261215120000_getraenke_mittags.sql` ausführen und Funktion `push` neu ausrollen (Supabase).
- [ ] Migration `20261216090000_exercises_technik.sql` ausführen (Kombi-Übungen, neue leere Spalte `exercises.technik`)
