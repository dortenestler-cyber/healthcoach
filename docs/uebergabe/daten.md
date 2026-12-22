# Übergabe · Daten (DA)
Belegt: frei

## Journal: „Nein“ speichern (22.12., Entwurfs-PR [DA], Konzept journal-bevel Paket 1)
- Migration `20261222090000_journal_habit_answers`: NEUE Spalte `diary_entries.habit_answers jsonb` (Standard `{}`; true Ja, false ausdrückliches Nein, fehlt = nicht beantwortet). `influences` bleibt die Ja-Liste.
- `lib/insights.ts` `habitAnswer`, `lib/habitStats.ts` `splitDays(diary, key, from, strict)`: „ohne“ = ausdrückliches Nein. Alte Tage ohne Antworten zählen weiter als „ohne“ (Übergang), mit `strict` nicht. Gleiche Regel in der Schlaf-Auswertung in `insights.ts`.
- Offen für [OF] Paket 2: Journal-Seite schreibt `habit_answers` und `influences` zusammen; Schalter „strenge Auswertung“ in Einstellungen. Weitere Stellen mit eigener Mit/Ohne-Rechnung (`zyklusSeite.ts`, `stimmung.ts`, `ursachen.ts`, `muster.ts`) nutzen noch `influences`.
- Wartet auf: Merge (Freigabe), Lauf Migrationen.

## Coach mit Gedächtnis (13.12., Entwurfs-PR, beide Rollen in einer Sitzung)
- Migration `20261218090000_coach_gedaechtnis`: Tabelle `coach_gedaechtnis` (Art muster/reaktion/versuch/von_dir, Status aktiv/ruhend/abgelehnt, `ruhe_bis`, RLS), Spalte `coach_hinweise.reaktion` (ok/stimmt_nicht/spaeter). Ohne Migration bleibt die App heil (Gedächtnis leer, Reaktion ohne Wirkung).
- Funktion `coach`: ein Absatz im Systemtext zu „Auffällig heute“ und „Gedächtnis“; der Inhalt kommt aus `lib/coachContext.ts` (Browser). `deno check` nicht gelaufen (Deno fehlt). Wartet auf: Merge, Läufe Migrationen und Funktionen.


## Karate-Block der Einheit (11.12., PR #300)
- Migration `20261217090000_workouts_karate`: `workouts.karate jsonb` (Liste `{ref, name, reps}`), gefüllt beim Beenden einer Live-Einheit (Fallback ohne Spalte). Wartet auf: Merge und Lauf der Migrationen.

## Getränke mittags (11.12., Entwurfs-PR)
- Migration `20261215120000_getraenke_mittags` (`drink_mid_push`, `drink_mid_sent_on`). `push` › `due`: ab 13 Uhr bis 15 Uhr Ortszeit einmal am Tag prüfen, unter der Hälfte des Ziels eine Mitteilung (`push/trinken.ts`, ohne Hitze-Zuschlag, den kennt nur die App). Schalter in Mitteilungen. Wartet auf: Migration und Funktion ausrollen; `deno check` und echte Mitteilung ungeprüft.
Zuletzt aktualisiert: 2026-12-02 · Sitzung: https://claude.ai/code/session_017zWr1UokKQcrMm9FtYMWK1

## Apple Health per Kurzbefehl (6.12., Entwurfs-PR)
Funktion `supabase/functions/health-import` (Schlüssel `hck_…` in `watch_tokens`, Bezeichnung „Kurzbefehl …“), Migration `20261214090000_apple_health` (`apple_at`). Schreibt in `garmin_daily` und `garmin_activities`: Garmin-Zeilen werden nur in leeren Feldern ergänzt, Apple-Zeilen (`apple_at` gesetzt, `synced_at` auf Tagesbeginn, damit der Garmin-Abruf weiter auslöst) werden aktualisiert. Einheiten haben negative `activity_id`; `garmin-sync` löscht sie, wenn Garmin dieselbe Einheit (±20 Min.) liefert. Nicht verfügbar über Apple Health: HRV, Stress, Body Battery, Schlafwert, Belastung (`training_load`). Wartet auf: Freigabe und Merge, Test der Kurzbefehl-Anleitung auf dem iPhone.

## Push-Ausbau: Pausenende, Warnungen, Periode verschoben (4.12., Entwurfs-PR, Wunsch der Nutzerin)
- Migration `20261210090000_push_pause_warnungen`: Schalter `pause_push`, `warn_push`, `periode_push` (alle an), Tabelle `push_geplant` (RLS), pg_cron-Job `health-coach-push-geplant` alle 10 Sekunden, ruft `push` mit `{"action":"geplant"}` nur auf, wenn etwas fällig ist.
- `push`: Aktion `geplant` (beansprucht jeden Eintrag atomar über `sent_at`, älter als 5 Minuten wird nur abgehakt); `due` ergänzt um Warnungen (Garmin-Schlüssel bei 7/3/1 Tag und abgelaufen, Abruf fehlgeschlagen; je Hinweis einmal, über `coach_hinweise.schluessel`) und Periode verschoben (erwarteter Beginn ≥ 3 Tage überschritten, einmal je Zyklus; Rechnung wie `periodStarts` in `lib/insights.ts`).
- App: `lib/push.ts` `planePausenPush`/`stornierePausenPush`, aufgerufen in `LiveEinheit`; drei Schalter in Mitteilungen.
- Ungeprüft: `deno check` (Deno fehlt), `10 seconds` in pg_cron, echte Mitteilung. Wartet auf: Merge, Läufe Migrationen und Funktionen.

## Uhr-Fassung der Rosette (2.12., Entwurfs-PR, Wunsch der Nutzerin, von der Oberflächen-Sitzung gebaut)
- `watch` `today`/`compact` liefert `rosette` (Zeichenkette, eine Ziffer 0–9 je Zyklustag bis heute, `-` ohne Daten) und `cycleLen`. Rechnung wie `targetScore` für heute; vergangene Tage ohne Check-in, daher leichte Abweichung zur App. Scheitert sie, bleibt `rosette` null.
- Zifferblatt: Schalter `rosette` (Garmin Connect, Standard aus), `FaceView.drawRosette` zeichnet einen Strich je Zyklustag am Rand, heute oben, kommende Tage Punkte; Farbmodus Bedeutung = Salbei, sonst Grau, Nacht dimmt.
- Store: Screenshot `6-zyklus-rosette.jpg` (Vorschau `watchface/tools/datenraster.html?rosette=1`, Beispieldaten), Beschreibung ergänzt.
- Ungeprüft: Kompilieren (Lauf „Uhr-App bauen“), `deno check`, Lesbarkeit an der Uhr (Strich-Anzeigen links/rechts und Linien nahe am Rand). Wartet auf: Merge, Läufe Funktionen und Uhr-App, Upload durch Nutzerin.

## Coach-Hinweise speichern (1.12., PR #208, Wunsch der Nutzerin)
- Migration `20261205090000_coach_hinweise`: Tabelle `coach_hinweise` (schluessel eindeutig je Konto, art, bereich heute/gesundheit, wichtigkeit, titel, text, ursache jsonb, gueltig_bis, gelesen_am, erledigt_am), RLS.
- `push/hinweise.ts`: `speichern`, `mitHinweis` (Mitteilung öffnet `/?hinweis=<id>` bzw. `/gesundheit?hinweis=<id>`), `koffeinHinweis` (Kaffee ab 14 Uhr aus `drink_log`, einmal am Tag, Mitteilung bei `drink_push`), `infektHinweis` (`today().infection` mit Ruhepuls/HRV gegen Median 28 Tage, ab Tagesstart-Zeit bis 20 Uhr). Training, Abend und Sauna speichern ihren Text mit. Fehlt die Tabelle, geht alles wie bisher raus.
- Gültigkeit: Training 18 h, Sauna und Abend 10 h, Koffein 12 h, Infekt 72 h.
- Geprüft: Syntax (Transpile), `tsc`. Ungeprüft: `deno check`, echte Mitteilung. Wartet auf: Freigabe und Merge, Läufe „Migrationen“ und „Funktionen hochladen“.


## Samstags-Saunahinweis (29.11., im PR #205, Wunsch der Nutzerin)
- Migration `20261204090000_saunahinweis`: `push_subscriptions.sauna_push` (an), `sauna_sent_on`. `push` `due` (alle 15 Min.) sendet samstags 10–14 Uhr Ortszeit einmal; ohne die Spalte sendet er nichts.
- Text `push/sauna.ts` (ohne KI): Wirkung, 1–2 Gläser Wasser mit Tagesziel, Tipp je Zyklusphase, bei HRV unter Bereich „lieber kurz“, bei Krankheit/Infekt „besser keine Sauna“. Kein Schwangerschaftshinweis (Entscheidung der Nutzerin). Schalter in Einstellungen › Mitteilungen.
- Ungeprüft: `deno check`, echte Mitteilung. Wartet auf: Merge, Läufe Migrationen und Funktionen.

## Coach-Bewertung nach dem Training (29.11., Entwurf-PR, wartet auf Freigabe)
- Mitteilung nach der Einheit (`push` `training`, schon vorhanden, einmal je Einheit über `notified_at`) nennt jetzt statt „Wie anstrengend war's?“: Belastung auf der ruhigen Skala, Hauptzone und Nutzen (Basis/Tempo/Sprint/Erholung), Fitness vorher → nachher und Form, einen ruhigen Satz. Ohne KI, keine Migration.
- Rechnung `_shared/bewertung.ts` spiegelt `lib/formAuswertung.ts` (Fitness 42 Tage, Ermüdung 7, Form-Stufen, `nutzenOf`); Tageswerte wie `dayLoadRaw` (`watch/target.ts`). Ändert der andere Zweig Grenzen dort, hier mitziehen. Fitness/Form erst ab 28 Tagen Verlauf. Scheitert die Bewertung, geht die Mitteilung ohne sie raus.
- Geprüft: Rechnung an Beispieldaten (Node), `tsc`. Ungeprüft: `deno check` (Deno fehlt), echte Mitteilung.
- Wartet auf: Freigabe/Merge der Nutzerin, dann Lauf „Supabase-Funktionen hochladen“.

## Kaffee und Tee zählen zum Wasserziel (28.11., Wunsch der Nutzerin, ohne Migration)
- Tasse oder Glas = 0,2 L, Anrechnung Kaffee 80 %, Tee 90 %, Alkohol 0 % (Schätzungen ohne Quelle, änderbar unter Einstellungen, `settings.data.drinkFactors` 0–1). `watch` liefert `drinks.fluid` (Wasser plus angerechnet), die Uhr zeichnet das Glas damit (ohne `fluid` nur Wasser). „Wenig getrunken“ bleibt Handeintrag.
- Uhr-App geändert (`Icons.fluid`): neues Paket `upload-uhr-app` nötig, Funktion `watch` hochladen.

## Uhr-App überarbeitet, Getränke loggen (PR #198, 28.11., Freigabe der Nutzerin)
- Migration `20261203090000_getraenke`: Tabelle `drink_log` (at, day, kind wasser/kaffee/tee/alkohol, amount, source), RLS. Trigger setzt die Tages-Haken `koffein_nach_14` (Kaffee ab 14:00 Berlin) und `alkohol` in `diary_entries.influences`, nimmt sie nur bei Ändern oder Löschen zurück. „Wenig getrunken“ bleibt Handeintrag. `push_subscriptions.drink_push`, `drink_sent_at`.
- `watch`: Aktion `drink` (kind, amount), `today` liefert `infection` und `drinks` (Wasser, Ziel 2 L / 2,5 L an Trainingstagen aus `settings.data.waterGoal`/`waterGoalTraining`, Kaffee, Tee, Alkohol, `coffeeAt`, `last`). Aktionen `flash` und `intake` bleiben für ältere Uhr-Versionen.
- `push` (`due`, alle 15 Min.): Erinnerung „Seit 3 Stunden nichts getrunken“ zwischen 8 und 20 Uhr, Anker = letztes Getränk, letzte Erinnerung oder 8:00.
- Uhr-App (`watch/source`): `MainMenu.mc` ersetzt durch `MainView.mc` (Liste mit Zeichen), `DrinkViews.mc` (Stand mit Glas, Mengenwahl), `Icons.mc`. Hitzewallung und Bufori entfernt (Bufori-Einnahmen erscheinen nicht mehr), Infekt-Zeile, Check-in als pushView. Store-Bilder und Beschreibung neu.
- Geprüft: Syntax der Funktionen (Transpile), `tsc`, `npm run build`. Ungeprüft: Monkey-C-Build (Lauf „Uhr-App bauen“ im PR), Darstellung auf der Uhr, Migration.
- Wartet auf: Freigabe und Merge durch die Nutzerin, danach Läufe „Supabase-Migrationen ausführen“, „Supabase-Funktionen hochladen“ und „Uhr-App bauen“ (Paket `upload-uhr-app`).

## Datenraster eigenständig, Layout A und C (PR #188, 26.11., Freigabe der Nutzerin)
- Anlass: Werte zu klein, Sonnenzeiten leer (nur Symbol, wirkte wie ein Kopf). Entwurf `Uhr-Datenraster-Lesbar` (Projekt-Dokument `claude/klickdummy-entwurf/Uhr-Datenraster-Lesbar.dc.html`, noch nicht im Klick-Dummy-Artefakt, keine Schreibrechte aus dem Projekt-Chat).
- Zifferblatt enthält nur noch das Datenraster. Monolith, Zyklus-Spur, Stapel, Eine Zeile entfernt; Code steht in Commit `1cdd02a` (`watchface/source/FaceView.mc`, `drawMinimal`). Die Nutzerin will sie einzeln noch einmal sehen, bevor sie eigene Zifferblätter werden.
- Einstellung `dlayout` (0 A „Ruhiges Raster“, 1 C „Werte am Rand“). Felder neu: `f_o1`–`f_o3`, `f_m1`–`f_m3`, `f_u1`–`f_u3`, `f_c` (nur C). In C stehen o1/o3 und u1/u3 schräg am Rand: Zwischenbild (`createBufferedBitmap`) und `drawBitmap2` mit `AffineTransform`, sonst gerade. Strich-Anzeigen nur in A. Alte Schlüssel `layout`, `s_*`, `s_l*` entfernt.
- Schrift `Mono` 26 px (416er: 24), neue `Mid` 29 px (27) für die Mitte; `Big` und die Ordner 260/280 entfernt. Datum „DO 26.11“, neues Sonnen-Icon 24 breit (`Icons.width`).
- Farbmodus unverändert (Einfarbig, Bedeutung je Wertfamilie, Nacht). Zeile Mitte jetzt hell statt gedämpft. Das Rot auf dem Foto der Nutzerin war der Nachtmodus der Uhr selbst.
- Bug Sonnenzeiten: `Fields.location` nimmt zusätzlich `Position.getInfo()` (neue Berechtigung `Positioning`) und als letzten Ersatz `lat`/`lon` aus den Einstellungen. Ungeprüft auf der Uhr, ob die Position so ankommt.
- Store: `watchface/tools/datenraster.html` zeichnet die Screenshots mit den Maßen aus `FaceView.mc`, `store_bilder.js` nutzt sie.
- Geprüft: Lauf „Uhr-App bauen“ grün, keine Warnungen. Ungeprüft: Darstellung auf der Uhr (kein Simulator), besonders die gedrehten Randwerte.
- Wartet auf: Merge durch die Nutzerin (Merge aus der Sitzung wurde abgelehnt), Upload und Rückmeldung zu Sonnenzeiten und Layout C.

## Intensität mit Training (PR #186, gemergt 25.11. 20:55, Migration und Hochladen grün) und Tagesverläufe (PR #187, 25.11., Freigabe der Nutzerin)
- Anlass: Bouldern (1 Std) brachte kaum Garmin-Intensitätsminuten, der Ring übernahm Garmins Tageswert 1:1.
- Migration `20261130130000_intensitaet_einheiten`: `garmin_activities.im_moderate`, `im_vigorous` (Garmins Minuten je Einheit). `actRow` füllt sie aus `moderateIntensityMinutes`/`vigorousIntensityMinutes`, `saveActivities` speichert ohne sie, solange die Migration fehlt.
- App (`lib/trainingLoad.ts`): `dayIntensity` = Garmins Tageswert + je Einheit `extraIntensity` = Dauer minus von Garmin gezählte Minuten (ohne Werte je Einheit: Minuten ab Zone 2 aus `hr_zones`). Gehen (`walking`, `casual_walking`) nur mit Garmins Minuten, außer in der App einer Sportart zugeordnet; „ignorieren“ zählt nicht. `weekIntensity` summiert `dayIntensity`. Genutzt von Ring, Detailseite (Tagesbalken), Kachel in `LoadCard`, `DaySentence`, `RatioCard`.
- `loadActivityIntensity` (`lib/garmin.ts`) lädt die Spalten getrennt, fehlen sie, nur `hr_zones`.
- Ungeprüft: ob die Personal API `moderateIntensityMinutes` in der Aktivitätenliste liefert. Sonst greift die Schätzung aus den Pulszonen.
- Tagesverlauf (Freigabe 25.11., PR #187, weil #186 vorher gemergt wurde). Migration `20261130140000_tagesverlauf`: Tabelle `garmin_snapshots` (user_id, at, day, steps, intensity_minutes, stress_avg, stress_*_s, RLS). `saveSnapshot` in `garmin-sync` speichert beim kurzen und vollen Abruf (nur `offset` 0) den Stand von heute, nur bei Änderung; Rückgabe `snapshotNote`. App: `lib/tagesverlauf.ts` (`dayCurve` verteilt Unterschiede zweier Stände gleichmäßig, je Stunde; Stress je Abschnitt aus Schnitt × gemessener Zeit), `components/heute/DayCurveCard.tsx` auf den Seiten Stress, Intensität (mit Trainingsminuten) und Belastung (Schritte). Muster-Bedingung `nachmittag_angespannt` (14–20 Uhr im Schnitt ab 51) über `MusterExtra.snapshots`.
- Geprüft: Verlaufsrechnung an Beispieldaten, Syntax der Funktion (Transpile). Ungeprüft: wie oft die Uhr synchronisiert, davon hängt die Feinheit ab.
- Wartet auf: Merge-Freigabe der Nutzerin, danach Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“.

## Bug: Intensitätsminuten bleiben nach dem Training stehen (PR #184, 25.11.)
- Ursache: Der kurze Abruf alle 15 Minuten (`quick`) holte nur Aktivitäten, die Tageszusammenfassung nur der volle Abruf (Morgen, 19:37–21:37, App nach 60 Min, Ziehen auf Heute). Die Training-Einheit erschien, die Intensitätsminuten blieben auf dem Stand vom Morgen.
- `garmin-sync`: `quick` holt jetzt auch `dailysummaries` für gestern und heute und schreibt nur `steps` und `intensity_minutes` (ohne `synced_at`, damit die App den vollen Abruf weiter auslöst). Fehler landen in `summaryNote`, brechen nicht ab. Rechnung in `intensityMinutes()` ausgelagert.
- Erweiterung nach Freigabe: `quick` schreibt zusätzlich `stress_avg` und `bb_*` (gleiche Antwort, keine weitere Anfrage). Migration `20261130120000_abruf_stuendlich`: `garmin_day_tick` macht zwischen 6 und 22 Uhr jede Stunde zur Minute 37 den vollen Abruf `{days: 1}`, sonst den kurzen (vorher nur 19:37–21:37). Etwa 16 volle Abrufe am Tag; wegen Garmin-Limits und Laufzeit bewusst nicht alle 15 Minuten.
- `HeuteView`: Fehlermeldung „Der automatische Abruf um …“ statt „heute Morgen“, weil `garmin_sync_runs` jetzt stündlich Einträge bekommt.
- Geprüft: Syntax der Funktion (TypeScript-Transpile), `tsc`, `npm run build`. `deno check` nicht möglich (Deno fehlt in der Sitzung).
- Merge freigegeben 25.11. Nächster Schritt: Läufe „Supabase-Migrationen ausführen“ und „Supabase-Funktionen hochladen“ prüfen; in `garmin_sync_runs` sollten stündlich Einträge erscheinen.

## Vercel Hobby (PR #183, 25.11., Freigabe der Nutzerin)
- Pro-Tarif gekündigt, jetzt Hobby: 100 Deployments am Tag inkl. Vorschauen, Vercel-Cron nur einmal täglich (±59 Min).
- `vercel.json`: `ignoreCommand` ersetzt durch `git.deploymentEnabled` (`**` aus, `main` und `vorschau/**` an). Der alte Ignored Build Step legte für jeden Push auf einen Arbeitszweig trotzdem ein abgebrochenes Deployment an.
- Geprüft: Alle Zeitpläne (`garmin-morgen`, `garmin-tagsueber`, `health-coach-push`) laufen über pg_cron in Supabase, keine Vercel-Crons. Vom Tarifwechsel nicht betroffen.
- Regel in `CLAUDE.md` › Arbeitsweise ergänzt. Wartet auf: nichts.

## Tagesabschluss am Abend (PR #180, 25.11., Freigabe der Nutzerin)
- Migration `20261130110000_tagesabschluss`: `push_subscriptions.evening_push` (an), `evening_at` ('21:00'), `evening_sent_on`. `garmin_day_tick` macht um 19:37, 20:37, 21:37 einen vollen Abruf `{days: 1}` (Belastung aus dem Alltag), sonst den kurzen.
- `push`: `due` geht jetzt über alle Geräte; Tagesabschluss ab `evening_at` bis 23:30, einmal am Tag. `tagesabschluss`/`sleepPlan` in `push/nachrichten.ts` (Schlafbedarf wie `sleepNeed` in `lib/today.ts`, vereinfacht; ins Bett bis = übliche Aufwachzeit 14 Nächte minus Bedarf). Link `/tagebuch?abschluss=1`.
- Geprüft: `deno check`, Text an Beispieldaten.
- PR #180 gemergt 25.11., Migration und Hochladen grün. Wartet auf: erster Tagesabschluss am Abend.

## Tagesstart und Mitteilung nach dem Training (PR #179, 25.11., Freigabe der Nutzerin)
- Migration `20261130100000_tagesstart_training`: `push_subscriptions.training_push`, `show_values` (beide Standard an), `garmin_activities.notified_at` (alle bisherigen gesetzt), Funktion `garmin_day_tick` und Zeitplan `garmin-tagsueber` (Minute 7, 22, 37, 52; nur 6–22 Uhr Berlin) ruft `garmin-sync` mit `{quick: true}`.
- `garmin-sync`: `quick` holt nur die Aktivitäten von gestern und heute (eine Anfrage), dazu `syncDetails`, kein Eintrag in `garmin_sync_runs`. Nach Zeitplan-Läufen `notifyTraining()` → `push` `{action: "training"}` mit `PUSH_CRON_SECRET`. Abruf aus der App setzt `notified_at` neuer Einheiten (keine Mitteilung). `actRow`, `saveActivities` ausgelagert.
- `push`: `due` schickt den Tagesstart ab `remind_at` (wartet bis 2 Std auf Garmin-Werte der Nacht), auch wenn der Check-in schon da ist. `training` meldet Einheiten ohne `notified_at`, die vor höchstens 6 Std endeten. Texte in `push/nachrichten.ts`, `show_values = false` → neutraler Satz.
- `watch/today.ts`: Tagesrechnung aus `watch/index.ts` ausgelagert, nutzen Uhr und Tagesstart. `_shared/abschnitte.ts`: Erkennung für App und `push`; Lauf „Supabase-Funktionen hochladen“ überspringt Ordner mit `_`.
- Geprüft: `deno check` für garmin-sync, watch, push; Texte an Beispieldaten. Ungeprüft: Hochladen mit `_shared` und `../watch` (erster Lauf nach dem Merge zeigt es).
- PR #179 gemergt 25.11., Migration und Hochladen grün (auch mit `_shared`). Wartet auf: Tagesstart am Morgen und erste Trainingsmitteilung.

## Abschnitte aus dem Puls (PR #176, 25.11., Freigabe der Nutzerin)
- Migration `20261130090000_abschnitte`: `garmin_activities.hr_fine` (Puls je 5 s ab Beginn, `[]` = Garmin liefert keinen), `garmin_sets` (aktive Sätze aus `/exerciseSets`: `{s, d, r}`), `segment_count` (0–200, nur App).
- `garmin-sync/details.ts`: `/activity-service/activity/{id}/details` (zwei Pfadvarianten), `fineSeries`, `activeSets`; `syncDetails` in `index.ts` holt je Abruf höchstens 8 Einheiten ohne `hr_fine`, neueste zuerst. Scheitert der Pfad, Hinweis `detailNote`, nichts wird gespeichert. Sätze nur bei Krafttraining/HIIT oder Zuordnung Kettlebell. Rückgabe `detailUnits`, `detailNote`.
- Geprüft: `deno check`, Umrechnung an Beispieldaten. Ungeprüft: ob die Personal API den Detailpfad freigibt.
- PR #176 gemergt 25.11., Lauf „Supabase-Migrationen ausführen“ grün. Lauf „Supabase-Funktionen hochladen“ grün. Nächster Schritt: nach dem nächsten Abruf prüfen, ob `hr_fine` ankommt (`detailNote` leer).

## Garmin-Schlafwert entfernt (25.11.)
- Uhr: `supabase/functions/watch/schlaf.ts` (`sleepTotal`) rechnet den eigenen Schlafwert wie `lib/schlaf.ts` (geprüft: gleiche Werte an Testnächten). Readiness-Faktor SCHLAF mit festen Stufen (≥85 +3, ≥70 0, ≥55 −5, sonst −10), Feld `sleep` für das Zifferblatt liefert den eigenen Wert. `rangeFor` in `target.ts` exportiert und allgemein.
- `garmin-sync` speichert `sleep_score` nicht mehr.
- PR #171 gemergt, Lauf „Supabase-Funktionen hochladen“ grün. PR #172 Migration `20261129100000_ohne_garmin_schlafwert` (`drop column sleep_score`) gemergt.
- Nächster Schritt: an echten Nächten prüfen, ob `awake_count`, `sleep_awake_s`, `sleep_start_min` gefüllt sind.

Zuständig für `supabase/` (Migrationen und Funktionen), `watch/`, `watchface/`, `.github/`. Regeln: `docs/konzept-zwei-instanzen.md`.

## Coach-Texte und Uhrzeiten (25.11., Freigabe der Nutzerin)
- `supabase/functions/coach`: Ziele im SYSTEM-Text ohne festen Kyu und Termin (stehen in der Zusammenfassung), „Gibt die Frage eine Form vor, folgst du ihr“, keine Begriffe und Rechenwege erklären. Neuer Schalter `briefing: true`: kein Verlauf, keine Speicherung in `coach_messages`/`coach_chats`, kein Tageslimit. Nutzt die App für „Für heute“ und „Dein Monat“ (`lib/briefing.ts`). Kosten dieser Anfragen erscheinen deshalb nicht unter Nutzung.
- `supabase/functions/watch`: `plan[].time` immer leer (Uhrzeiten entfallen). Uhr und Zifferblatt kommen mit leerer Zeit zurecht, kein neues Upload-Paket nötig.
- Auslieferung über den Lauf „Supabase-Funktionen“ nach dem Merge.

## Karate-Prüfungen (PR #143, 25.11.)
- Migration `20261129090000_karate_pruefungen`: neue Tabelle `karate_progress` (user_id, item_key, status offen/uebe/sitzt, RLS), `karate_items.kyu` (1–5, Standard 5) und `status` (alte Haken → sitzt), Kategorie „Begriffe“. `done` bleibt und wird mitgeschrieben. Backup enthält `karate_progress`.
- Gemergt 25.11., Lauf „Supabase-Migrationen ausführen“ grün.



## Training erfassen (PR #130, 24.11.)
- Migration `20261128110000_training_erfassen`: `planned_sessions.duration_min` (1–600), `rpe` (1–10), löscht offene Vorlage-Einheiten ab heute. `ensurePlanned`/`applyWeek` sind aus `lib/training.ts` entfernt.
- Gemergt 24.11., Lauf „Supabase-Migrationen ausführen“ grün.

## Belastung wie bei Bevel (PR #127, 24.11.)
- `garmin-sync/alltag.ts`: Stufe „leicht“ ab 20 % Herzfrequenzreserve, halbes Gewicht, nur in Abschnitten ab 10 Minuten. `LOAD_VERSION` 3, Feld `leicht`. Alte Tage rechnet der Abruf nach (21 je Abruf, 90 Tage).
- `watch/target.ts`: `loadToPct`, `dayLoadPct`, `usualLoad`, persönliches Ziel wie in der App. Glance kappt die Anzeige weiter bei 99.
- Nächster Schritt: nach dem Hochladen prüfen, ob `load_daily_min.v` = 3 ankommt (Daten prüfen).

## Stand in einem Satz
Korridore Teil B Daten ist fertig und läuft (PR #63–#73): Alltagslast aus dem Tagespuls, Readiness der Uhr wie in der App, Morgen-Abruf 6:15 Uhr bestätigt. Push eingerichtet (Secrets, Tresor, Testmitteilung angekommen, 23.11.). Keine offenen PRs.

## In Arbeit
- PR #111 und #113 (gemergt 24.11., Upload grün): Morgen-Erinnerung kam nie. „Daten prüfen“ hat jetzt einen Push-Teil (Zeitplan, Läufe, `net._http_response`, Geräte, Check-in-Zeitpunkte). Ursache: Supabase lehnte jeden Zeitplan-Aufruf mit `401 Missing authorization header` ab. `push` wird jetzt mit `--no-verify-jwt` hochgeladen. Wartet auf: Bestätigung, dass die Erinnerung ankommt. Danach (8:00/8:15 Uhr) Abbruch nach 5 s bzw. 503 beim Aufwachen, `last_sent_on` blieb leer: Zeitplan jetzt mit `timeout_milliseconds := 60000` (Migration `20261128100000_push_zeitplan_wartezeit`). Offen, nur auf Wunsch: `last_sent_on` erst nach erfolgreichem Senden setzen.
- PR #108 (gemergt 23.11., Migration und Upload grün): Sport und Stress automatisch im Tagebuch. Migration `20261127110000_gewohnheiten_auto` (`diary_entries.auto_set`, `auto_off`, `manual`). `garmin-sync/habits.ts` (Regeln, `applyAuto`), `syncAutoHabits` in `index.ts` nach der Alltagslast, nur beim Abruf bis heute: 14 Tage, beim ersten Mal (noch kein `auto_set`/`auto_off`) 365 Tage. Neue Einträge mit `manual = false` und `ignoreDuplicates`, damit nichts Eigenes überschrieben wird. Stress für heute erst ab 20 Uhr. Rückgabe `habitDays`, `habitNote`.
- PR #106 (gemergt 23.11., Migration grün): Migration `20261127100000_sportart_eisprung` holt die am 23.11. freigegebenen Spalten nach, die nie angelegt wurden: `garmin_activities.sport_override` (Prüfung auf die sechs Werte), `sport_label` (bis 40 Zeichen), `diary_entries.ovulation_signs` (text[]). Fiel auf, weil die Einheit-Seite beim Zuordnen „Could not find the 'sport_label' column“ meldete.
- PR #101 (Training-Insights, gemergt 23.11., Migration und Upload grün): Migration `20261127090000_training_insights` (`garmin_activities.hr_zones` Minuten je Zone 0–5, `hr_series` Puls je 5 Minuten ab Beginn, `rpe` 1–10 nur aus der App). `garmin-sync`/`alltag.ts`: `computeDay` liefert `actDetail` je Aktivität, `actDetailRow`/`mergeActDetail` bauen die Zeilen, gespeichert zusammen mit `hr_points`. Fehlen die Spalten, speichert er nur `hr_points`. Nur Tage, die `syncAlltag` rechnet, bekommen Werte. Nach dem Merge: Läufe prüfen, danach „Daten prüfen“, ob `hr_series` ankommt.
- PR #90 (gemergt 23.11., „Daten prüfen“ 12:36: `awake_count` und `spo2_avg` an 3 von 14 Nächten, also alle aus dem Abrufzeitraum; ältere Nächte nur über „Ein Jahr laden“ im Verlauf): `awake_count`, `spo2_avg`, `spo2_low` aus der Schlafübersicht. `skin_temp_delta`, `sleep_levels`, `sleep_detail_diag` per Migration entfernt, Nacht-Abfrage (`dailySleep`) und Fehlersuche aus `garmin-sync` entfernt, `skin` aus `watch`, Zifferblatt-Feld 31 entfernt (Nummer bleibt frei, gilt als leer), `lib/backup.ts` lässt entfernte Spalten beim Einspielen weg. Nach Merge und Synchronisieren „Daten prüfen“ (Abschnitt „Nachtwerte“).
- PR #93 und #96 (gemergt 23.11.): Glance nach Vorlage (`docs/bilder/vorlagen/18-uhr-glance.png`): Tagesziel bisher in Segmentziffern, Zielbereich, Faktoren mit Abzug, nächste Einheit. `watch` liefert dafür `load` (wie `dayLoad`), `band` [lo, hi] und `factors` [{k, e}]; `targetScore` in `watch/target.ts` gibt dazu Bereich und Faktoren zurück. Monkey C nur über den Lauf `watch-build` geprüft.
- Konzept Zifferblatt Fenix 9 Pro 47 mm (454 px): `docs/entwurf-zifferblatt.html`, veröffentlicht unter https://claude.ai/artifact/QT4fgePZ9sizxoYyygED86. Vorlagen aus dem Klick-Dummy: `docs/bilder/vorlagen/17-uhr-zifferblatt.png`, `18-uhr-glance.png`. In Arbeit: Layouts 15 Monolith, 17 Zyklus-Spur, 19 Stapel, 20 Eine Zeile (Einstellung `layout`, Felder `s_l1`–`s_l3`, Schrift `Big` nur Ziffern, `watch` liefert `cycleLen`). „Immer an“ zeigt bei allen Layouts die Monolith-Uhrzeit mit dünnem Strich (≈ 7 % Pixel). Farbmodus `cmode` (0 Einfarbig, 1 Bedeutung, 2 Nacht) und `nauto` (Nacht zur Schlafenszeit aus `UserProfile`, neue Berechtigung) ersetzen `c_*`; Familien je Wert in `Fields.FAM`/`GFAM`. Pixel: Linien spiegelgleich, Segmente mit gerader Strichstärke, Icons gerundet.
- Ergebnis PR #87 (23.11. 12:12): Einzelne Nacht nur über `/wellness-service/wellness/dailySleep?date=`, liefert dieselben Felder wie die Übersicht. Weder Hauttemperatur (kein Feld mit „temp“, kein `skinTempDataExists`) noch `sleepLevels`. Vorhanden und noch ungenutzt: `awakeCount`, `avgSleepStress`, `averageSpO2Value`/`lowestSpO2Value`, `lowestRespirationValue`/`highestRespirationValue`, `avgHeartRate`, `breathingDisruptionSeverity`, `sleepAlignment.*`, `sleepNeed.*`. Nächster Schritt nach Entscheidung der Nutzerin: Nacht-Abfrage und `sleep_detail_diag` entfernen (bringt nichts Neues, kostet Abrufe), ggf. `awakeCount` speichern.
- Ergebnis PR #84 (23.11. 12:00): `dailySleepData` unter allen vier Pfaden 404 (wie `dailyStress`). Hauttemperatur weiter 0 Nächte, obwohl Garmin Connect sie zeigt. PR #87: Feldnamen der Schlafübersicht (`keyPaths`, nur Namen) in `sleep_detail_diag.uebersicht_felder`, Zeitachse auch aus der Übersicht lesen, zwei weitere Pfade (`dailySleep?date=`).
- PR #84 (gemergt): je Nacht `dailySleepData` (Pfade `SLEEP_PATHS`), Zeitachse in `sleep_levels`, Hauttemperatur aus der Nacht, Fehlersuche in `sleep_detail_diag` (nur Feldnamen). Nach Merge und Synchronisieren „Daten prüfen“ starten: Abschnitte „Einzelne Nächte“ und „Fehlersuche Schlaf-Detail“. Je nach Ergebnis Feldnamen in `findSkinTemp`/`sleepLevels` anpassen, danach `sleep_detail_diag` wieder entfernen (Spalte bleibt leer oder per Migration löschen).
- Sonst nichts. Nächste mögliche Aufgaben, kein Eilfall:
  - „Energie über den Tag“: `bb_curve` nur an wenigen Tagen. Prüfen, ob der Body-Battery-Pfad nur für kurze Zeiträume antwortet (mit „Daten prüfen“ zählen, Spalte `energiekurve`).
  - Uhr: Belastungsring mit Alltag (Konzept Teil B, „später“), sinnvoll nach Teil B Anzeige der Oberfläche.

## Was Garmin liefert (Personal API, geprüft 22./23.11.)
- Tagespuls: `/wellness-service/wellness/dailyHeartRate?date=` ✓
- Schrittverlauf (`dailySummaryChart`), Stressverlauf (`dailyStress/{Tag}`, `dailyStress?date=`), Profil (`socialProfile`): alle 404. `garmin-sync` versucht Stress je Lauf noch einmal (zwei Abrufe), falls Garmin ihn freischaltet.
- Tageszusammenfassung: `calories.burnedActive` ✓, keine aktive Zeit (`active_s`, `highly_active_s` bleiben leer).
- Hauttemperatur: „Daten prüfen“ 23.11.: 0 von 71 Tagen mit `skin_temp_delta`, noch nie gefunden. Weder die Schlafübersicht (`dailySleepSummariesByDate`) noch der Rückgriff auf einzelne Nächte (`dailySleepData?date=`) liefern ein bekanntes Feld. Die gefundenen Feldnamen mit „temp“ (`sleepTempKeys`) gehen nur an die App und werden nirgends angezeigt oder gespeichert. Vorschlag an die Nutzerin: Feldnamen (ohne Werte) in `garmin_sync_runs` schreiben und `skinTempDataExists` auswerten.
- Schritte je Aktivität: bisher keine (`garmin_activities.steps` leer), Feldname ungeklärt.
- Alltagslast Version 2: ohne Bewegungsdaten zählt Zone 1 ab 10 Minuten am Stück, Zone 2 und höher immer (`bewegung: "dauer"`). Ältere Tage (v1) rechnet jeder Abruf nach.

## Wartet auf
- Nutzerin: Upload der Pakete im Garmin-Entwicklerportal (PR #96 gemergt), danach Zifferblatt und Glance auf der Uhr prüfen.

## Für die andere Rolle
- Oberfläche: Entscheidung der Nutzerin (23.11., Logbuch): **Temperatur vollständig aus der App entfernen.** Ab PR #90 gibt es `garmin_daily.skin_temp_delta` nicht mehr (Abfragen mit `select("*")` laufen weiter, der Wert fehlt einfach). Bitte entfernen: Kachel und Hinweise in `components/heute/GlanceTiles.tsx` und `HeuteDetail.tsx` (auch Serie „temperatur“ ab 5 Tagen), `components/verlauf/VerlaufDetail.tsx`, `components/charts/LineBand.tsx`, `components/zyklus/ZyklusView.tsx`, `components/gesundheit/HabitDetail.tsx`, in `lib/` `garmin.ts` (Typ, Kennzahl), `baseline.ts`, `today.ts`, `cycle.ts`, `ovulation.ts`, `zyklusSeite.ts`, `habitStats.ts`, `coachContext.ts`, `useGarminSync.ts` (`skinTempNights`, `skinNote` kommen nicht mehr). Konzepte in `docs/` anpassen (Heute-Einstieg: vierte Kachel statt Hauttemperatur).
- Oberfläche: Neu ab PR #90 in `garmin_daily`: `awake_count` (wie oft wach in der Nacht), `spo2_avg`, `spo2_low` (Sauerstoffsättigung im Schlaf in %). Wunsch der Nutzerin: Wachphasen auf der Schlaf-Seite zeigen (nur Anzahl und Gesamtdauer `sleep_awake_s`, eine Zeitachse liefert Garmin nicht). Kommen an (geprüft 23.11.), kann genutzt werden. Typen in `lib/garmin.ts` fehlen noch.
- Oberfläche: Dein Wunsch „Readiness der Uhr angleichen“ ist mit PR #70 erledigt (gemergt). Die Stresskurve (`stress_curve`) bleibt leer, Garmin liefert sie nicht: Karte „Stress im Tagesverlauf“ entsprechend erklären. `lib/alltagslast.ts`: `v` kann 1 oder 2 sein, `bewegung` neu „stress“ oder „dauer“ (Zone 1 ab 10 Minuten am Stück).
- Oberfläche: PR #63 ist gemergt (Migration grün). Ab dem nächsten Abruf liegt die Alltagslast in `garmin_daily.load_daily_min` (Typ und `readLoadDay` in `lib/alltagslast.ts`). Tageslast = `last_training + last_alltag` (gleiche Einheit wie Garmin-Last, ÷ 150 = %). `quelle: "schritte"` heißt „geschätzt aus Schritten“. Außerdem neu: `hr_curve` (96 Werte), `steps_outside_acts`, `active_s`, `highly_active_s`, `active_kcal`. `faktor = null` heißt: noch Startwert (unter 3 Trainings mit Puls). Für Einstellungen: `LOAD_ZONES`, `puls_ruhe`, `puls_max`, `puls_max_quelle`.
- Oberfläche: `lib/insights.ts` `loadPercent` und `lib/today.ts` `loadByDay` sind deine (Teil B Anzeige), ich ändere sie nicht.

## Fallstricke
- Uhr nur über das Garmin-Entwicklerportal (Regel in `CLAUDE.md`). Store-Bilder mit `node watchface/tools/store_bilder.js` neu erzeugen (zeichnet mit `window.HC` aus `docs/entwurf-zifferblatt.html`), wenn sich Layout oder Glance ändern. Der Lauf „Uhr-App bauen“ packt `upload-zifferblatt` und `upload-uhr-app`. Glance- und Menü-Screenshot sind nachgezeichnet, nicht aus dem Simulator.
- `watch/target.ts` ist ein Nachbau von `lib/insights.ts` `computeTarget` und `lib/baseline.ts`. Ändert die Oberfläche dort etwas, muss die Uhr nachziehen (Bitte in „Für die andere Rolle“).
- Datenbank lesen ohne eigenen Zugang: Ablauf „Daten prüfen“ (`.github/workflows/daten-pruefen.yml`, PR #66) von Hand starten, er gibt nur Zählwerte aus. Abfragen dort ergänzen, nie Gesundheitswerte ausgeben.
- PRs mit Migrationen oder Änderungen an Supabase-Funktionen nie selbst mergen.
- Neue Migrationen brauchen einen Zeitstempel nach `20261124090000` (die letzte). Vor dem Anlegen `ls supabase/migrations | tail -1` prüfen.
- Jede Migration muss mehrfach laufen dürfen (`if not exists` usw.), der Workflow hat am Anfang alle einmal ausgeführt.
- `garmin-sync` läuft ohne JWT-Prüfung am Eingang (Einstellung im Workflow) und prüft Login oder Server-Schlüssel selbst. Nicht zurückdrehen, sonst scheitert der Morgen-Abruf.
- `supabase/setup-cli` mit fester Version, „latest“ scheitert am Abfragelimit von GitHub.
- Supabase liegt in Irland (`eu-west-1`), nicht in Frankfurt (PR #55).
- Funktion prüfen: `deno` per `npm i -g deno`, dann in einer Kopie mit `deno.json` `{"nodeModulesDir":"auto"}` `deno check index.ts` (im Repo fehlt die Einstellung). Es gibt kein `package-lock.json`: `npm install` statt `npm ci`, die erzeugte Sperrdatei nicht committen.
- Die Pfade für Tagespuls und Schrittverlauf der Garmin Personal API sind nicht dokumentiert, es werden Pfade aus Garmin Connect versucht. Ohne Schrittverlauf erkennt `garmin-sync` Bewegung am Stresswert −2, ohne beides zählt der Alltag erst ab Zone 2.

## Erledigt seit letzter Übergabe
- PR #73 gemergt: heutiger Tag am Morgen richtig, `diag` raus, Upload grün
- Readiness der Uhr passt zur App (Nutzerin, 23.11.)
- Morgen-Abruf 6:15 Uhr läuft (23.11. bestätigt)
- PR #70 gemergt: Alltag Version 2, Readiness der Uhr wie in der App
- PR #66 gemergt: Ablauf „Daten prüfen“ (nur lesend)
- PR #63 gemergt: Alltagslast Daten, Migration `20261124090000_alltagslast.sql` und Upload von `garmin-sync` grün
- Zifferblatt: Feld 35 „Getränke (Liter)“ und Strich-Anzeige 10 „Getränke-Ziel“ aus `water`/`waterGoal` (Deziliter) der Kurzübersicht. Uhr-App: neue Manifest-Kennung und Name „Health Coach Uhr“ (alte Kennung bei Garmin gesperrt).
