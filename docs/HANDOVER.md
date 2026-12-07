# Übergabe für neue Claude-Instanzen (Stand 7.12.2026)

Kurzfassung für nahtloses Weiterarbeiten. Verbindliche Regeln stehen in `CLAUDE.md`, Rollen und Belegt-Zeile in `docs/konzept-zwei-instanzen.md` und `docs/uebergabe/`. Offene Nutzerinnen-Aufgaben: `AUFGABEN.md`. Entscheidungen: `docs/uebergabe/entscheidungen.md`.

## 1. App-Aufbau
Next.js 15 (App Router, React 19, TypeScript), Supabase (EU, RLS auf jeder Tabelle), Vercel Hobby (nur `main` baut). Eine Nutzerin (Dodo). Immer dunkel.

**Seiten (`app/`)**
- `page.tsx` + `heute/[wert]`: Heute (Rosette, fünf Ringe, Detailseiten je Ring)
- `tagebuch`: Check-in, Symptome, Gewohnheiten, Getränke, Gewicht
- `training`: `kraft` (Logging, `import` für Bevel-Screenshots), `uebungen` (Bibliothek, 214 Übungen), `karate` (`grundschule`, `ueben`), `plan`, `baukasten` (Drag and Drop), `einheit/[id]`, `bouldern`, `kettlebell`
- `zyklus` (+ `jahresring`), `gesundheit` (+ `gewohnheit`), `muster`, `verlauf`, `kalender`, `coach`, `getraenke`, `tagesziel`, `begriffe`, `wert`, `version`
- `einstellungen`: `garmin`, `mitteilungen`, `medikamente`, `gewohnheiten`, `schnellaktionen`, `wasser`, `profil`, `coach`, `daten`, `funktionen`, `nutzung`

**Logik** liegt in `lib/` (z. B. `insights.ts`, `cycle.ts`, `formAuswertung.ts`, `alltagslast.ts`, `kraft.ts`, `push.ts`, `garmin.ts`). Komponenten in `components/`, Farben und Abstände nur über Variablen in `app/globals.css`.

**Supabase-Funktionen (`supabase/functions/`)**
- `garmin-sync`: holt Garmin-Daten (Tageswerte, Einheiten, Schlaf, Gewohnheiten)
- `health-import`: Apple Health per Kurzbefehl (Schlüssel `hck_…` in `watch_tokens`)
- `push`: Mitteilungen (Training, Abend, Sauna, Koffein, Infekt, Pausenende, Garmin-Warnungen, Periode verschoben); Tabelle `push_geplant`, pg_cron alle 10 s
- `coach`: Claude-API (Modi u. a. Plan, Screenshots), `watch`: Daten für Uhr-App und Zifferblatt (`watch/`, `watchface/`)
- `_shared`: gemeinsame Rechnung (`bewertung.ts`, `abschnitte.ts`)

Migrationen laufen nach dem Merge automatisch (GitHub-Workflow); Funktionen über „Supabase-Funktionen hochladen“. Zeitpläne nur in pg_cron.

## 2. Garmin-Anbindung
- Direkter Weg (`garmin-sync`): Der Token-Endpunkt liefert seit dem 4.12. **500**, auch mit neuem Schlüssel (132 Zeichen, sauber, `GCDC_`-Format). Liegt wohl bei Garmin. PR 271: Wiederholung und Diagnose; PR 285: nur noch **ein Versuch**. Später erneut prüfen, ggf. Garmin-Support mit `cf-ray` anschreiben. Anleitung: `anleitungen/garmin-schluessel.md`.
- Ersatzweg **Apple Health per Kurzbefehl** (PR 284, Hilfetext PR 286): iPhone-Kurzbefehl schickt Schritte, Ruhepuls, Kalorien, Schlaf, Einheiten an `health-import`. Schlüssel unter Einstellungen › Garmin › Apple Health. Garmin-Zeilen werden nur in leeren Feldern ergänzt, Apple-Zeilen (`apple_at`) aktualisiert; Einheiten mit negativer `activity_id` löscht `garmin-sync`, sobald Garmin dieselbe Einheit (±20 Min.) liefert. **Nicht über Apple Health: HRV, Stress, Body Battery, Schlafwert, Belastung.** Anleitung: Projektordner `kurzbefehl-garmin/anleitung.html` und in der App unter „Hilfe bei Fehlern“.
- Training wird parallel in der App aufgezeichnet, Puls kommt nachträglich von Garmin; Log und Garmin werden automatisch zusammengeführt (keine Doppelungen).

## 3. Wichtige Code-Entscheidungen
- Web-App bleibt, kein Bluetooth/Live-Puls.
- Belastungsskala: 100 % = 200 Last, Alltag 60 % (`docs/konzept-belastung-skala.md`); Korridore je Zyklusphase und kranke Tage zählen nicht (`docs/konzept-korridore-alltagslast.md`).
- Rechnungen sind doppelt vorhanden (App `lib/` und Funktionen `_shared/`, `watch/target.ts`): bei Änderungen beide anpassen (z. B. `formAuswertung.ts` ↔ `bewertung.ts`).
- Krafttraining: Tabellen `exercises`, `workout_templates`, `workouts`, `workout_sets` (Satztyp, Supersätze); Kabel/Maschinen als `equipment`; Übung in Plan übernehmen; Bevel-Screenshot-Import über `coach`.
- Karate-Grundschule (DKV Shotokan, Ziel 5. Kyu), Tabelle `karate_uebung`, Üben ohne Wochenziel; Figuren im Stil der weiblichen Körperkarte (`lib/karate`, `lib/freiFiguren.ts`, `lib/maschinenFiguren.ts`).
- Push-Ausbau (PR 273): Pausenende-Push über `push_geplant`, Garmin-Warnungen 7/3/1 Tag, „Periode verschoben“; alles standardmäßig an.
- Mehrere Trainingsziele (263), neue Einstellungen (260), Rosette ohne Kachel.
- Keine Diagnosen, keine Dosierungsvorschläge, keine festen Farbwerte in Komponenten.

## 4. UI-Vorlieben und Look
- Liquid Glass auf Seiten mit Wetterszene, Wetterszene auf allen Seiten, **Animation nur auf Heute**, Regentropfen Variante B (dezente Spuren).
- Eingaben: Zeilen mit Blatt, Segmente statt Schieberegler, keine Ansichts-Auswahl-Chips, Werte untereinander, Blöcke nur einblenden, wenn nötig; Auswahl in dezentem Schiefergrau.
- Figuren und Übungsbilder im Stil der weiblichen Körperkarte.
- Deutsch, knapp, keine Hinweis- und Erklärtexte (siehe `CLAUDE.md`). „Kettlebell“, nie „Glocke“.

## 5. Arbeitsweise
- **Pro Anfrage ein frischer Thread** (Cache-Kosten), Projektspeicher kurz halten.
- Kleine Anpassungen **gebündelt in einem PR**; wenige Pushes, ein Merge. Eigener Zweig, nie direkt `main`.
- Änderungswünsche erst sammeln und nach Freigabe umsetzen, Bugs sofort. Vor Umbauten kurz die Lösung beschreiben.
- Eigene PRs selbst mergen, wenn `tsc` und `npm run build` grün sind; bei Migrationen und Supabase-Funktionen auf Freigabe warten (Merge der Nutzerin ist die Freigabe).
- Uhr-Änderungen liefern fertiges Garmin-Upload-Paket (`.iq`, Icon, Screenshots, Text).
- Mockups und Konzepte liegen im Projektordner (nicht im Repo): `konzepte/` (eintraege-schlanker, push-ausbau, rhythmus-pitch, coach-hinweis…), `trainings-import-logging/`, `krafttraining-logging-neu/`, `karate-grundschule/`, `plan-baukasten/`, `trainingsplan/`, `uebungsbibliothek/`, `kurzbefehl-garmin/`, `liquid-glass/`, `wetter-hintergrund/`, `regentropfen/`, `medikamente-einstellungen/`, `einstellungen-aufgeraeumt/`, `gesundheit/`, `pitch/rhythmus/` (Pitch „Folia“, nur Frauen, ohne Gratis-Tarif).

## 6. Offene Punkte
- iPhone-Tests von Dodo: Krafttraining-Logging, Pausen-Ton, Pausen-Push, Garmin-Verknüpfung, Import (Bevel-Screenshots).
- Kurzbefehl auf dem iPhone bauen und testen (Quelle Garmin Connect filtern, Automation 8:00 und 21:30).
- Garmin-Token-500 erneut prüfen, ggf. Support.
- Posen der Karate-Grundschule prüfen.
- Zweite Positionen und eigene Fotos für Übungen (braucht Migration).
- Vorläufige Belastung ohne Garmin-Treffer.
- Offene Migrations-/Funktions-Freigaben: `AUFGABEN.md`.

## 7. Testliste (iPhone)
1. Krafttraining: Einheit starten, Satz abhaken, Satztyp und Notiz, Supersatz, Beenden, Bearbeiten, Rückgängig.
2. Pause: Ton am Ende; Push „Pause vorbei“ bei gesperrtem Gerät.
3. Garmin: am nächsten Tag Verknüpfung der Einheit ohne Doppelung; Garmin-Warnung bei Schlüsselablauf.
4. Import: Bevel-Screenshots → Plan.
5. Kurzbefehl: Schlüssel erzeugen, Lauf, Daten in Heute; keine Doppelung bei späterem Garmin-Treffer.
6. Karate-Grundschule: Posen, Zählen speichert.
7. Plan-Baukasten (Drag and Drop, auch iPad), Übungsbibliothek (Kabel, Favorit, ausblenden).
8. Heute: Ziehen zum Aktualisieren, Ringe → Detailseiten, Animation nur dort.
9. Mitteilungen: Saunahinweis (samstags), Coach-Bewertung nach Training, Periode verschoben.
10. Vor jedem PR: `npx tsc --noEmit` und `npm run build`.
