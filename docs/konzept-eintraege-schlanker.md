# Konzept: Einträge schlanker, klarer und professioneller

Stand 2.12.2026 (Version 2) · noch kein Code, kein PR · Bauen erst nach deinem Ok
Mockup: `eintraege-schlank/mockup.html` und `mockup.png` (alle Werte sind Beispieldaten)
Entschieden von Dodo (2.12.): Zeilen mit Blatt · Segmente für den Check-in · Gewicht ins Tagebuch · es fehlen Eintragsarten.

## Ziel in einem Satz
Die App soll nicht mehr nach Eigenbau aussehen, sondern wie ein Produkt mit einem durchgängigen Designsystem (Richtung Apple Health, Oura, Whoop), und das Erfassen soll mit wenigen Tipps und ohne Überladung gehen.

## 1. Was heute nach Eigenbau wirkt (im Code gemessen)
| Befund | Zahl in `app/globals.css` und Komponenten | Wirkung |
|---|---|---|
| Schriftgrößen ohne Skala | rund 20 verschiedene, darunter Halbgrößen (9,5 · 11,5 · 12,5 · 13,5 px) | Texte wirken nie ganz gleich, Hierarchie ist zufällig |
| Radien | 50 %, 999, 99, 3, 4, 10, 12, 18, 24 px nebeneinander | Ecken passen nicht zusammen |
| Abstände | viele Einzelwerte (`12px 14px`, `10px 0`, `8px 0` …) | Rhythmus fehlt |
| Pillen und Umschalter | über 20 Varianten (`chip`, `pill`, `pill-sm`, `kp-chip`, `segmented` …) | Gleiches sieht unterschiedlich aus |
| Textzeichen als Icons | `›` `‹` `✓` `×` in rund 37 Dateien, dazu ein eigener Sport-Icon-Satz | Icons ohne gemeinsame Strichstärke und Größe |
| Eingabeelemente | Schieberegler (nur Check-in), Browser-Zeitfeld, Browser-Datumsfeld, Zahlenfeld | Browser-Optik bricht den Stil |
| Zustände | meist nur Standard und Gewählt | kein Gedrückt, Fokus, Laden, Fehler einheitlich |
| Rückmeldung | Text wie „Speichert …“, „30 Sekunden“ | wirkt wie ein Formular, nicht wie ein Produkt |
| Haptik | ein Aufruf im Monatskalender | praktisch keine |
| Karten-Stapel | 9 Karten im Tagebuch, alle gleich laut | keine Gewichtung |

## 2. Das Designsystem (Mockup, linke Tafel)
- **Schrift:** Inter, genau 7 Stufen. Display 44/48 · Titel 28/34 · Überschrift 20/26 · Text 16/22 · Betont 15/20 · Klein 13/18 · Gruppe 11/14 in Versalien. Ziffern in gleicher Breite. Kein Wert dazwischen.
- **Abstände:** Vielfache von 4 (4 · 8 · 12 · 16 · 24 · 32). Zwischen Gruppen 24, zwischen Karten 12, Innenabstand der Zeile 12 × 16.
- **Radien:** Karte 24, Kachel 18, Steuerung 14, Pille voll rund. Sonst nichts.
- **Tiefe:** Auf dunklem Grund wirken Schatten kaum, deshalb Karte = feine Kante plus 1 px Lichtkante oben, Blatt = weicher Schatten und Lichtkante. Keine Rahmen um alles.
- **Icons:** eine Familie, 24er Raster, Strich 1,75, runde Enden, Farbe vom Text. Ersetzt Textzeichen. Die vorhandenen Sport-Icons bleiben und gleichen nur die Strichstärke an (2 → 1,75).
- **Farbrollen:** Je Bereich ein Dreiklang aus Farbe, getönter Fläche und hellem Text (`--recovery`, `--recovery-bg`, `--recovery-fg` gibt es schon). Neu dazu: Getränke (Wasserblau). Hauptaktion bleibt hell auf dunkel. Farbe nie ohne Wort.
- **Zustände:** Jedes Element hat Standard, Gedrückt (Skalierung 0,97, 120 ms), Gewählt, Deaktiviert, Fokus (2-px-Ring), dazu Laden (Platzhalter in Zeilenform) und Fehler (Amber mit Wort).
- **Bewegung:** 120 bis 280 ms, sanft auslaufend, Blatt mit Feder. Bei „Bewegung reduzieren“ nur Überblenden.
- **Haptik:** Tabelle im Mockup (leicht bei Auswahl, Erfolg beim Speichern). **Ehrlicher Vorbehalt:** Safari auf dem iPhone unterstützt die Vibrations-Schnittstelle des Webs nicht. Echte Haptik bräuchte eine native Hülle (z. B. Capacitor). Das ist ein eigener Entscheidungspunkt, die Bewegungen gelten auch ohne.

## 3. Das Erfassen (Mockup, rechte Hälfte)
**Übersicht = Zeilen.** Eine Zeile je Eintragsart: Symbol im getönten Feld, Titel, Zusammenfassung, rechts ✓ (erledigt), + (leer) oder › (hat Inhalt). Gruppen mit kleiner Zwischenzeile:
- **Morgens:** Check-in
- **Körper:** Blutung · Symptome · **Gewicht** (neu im Tagebuch, nur Trend)
- **Tag:** Getränke · Training · Training planen* · Gewohnheiten · Muskelkrämpfe
- **Gesundheit:** Medikamente · Krank oder verletzt*
- **Abend:** Tagesabschluss (ab 17 Uhr)

\* **Vorschlag von mir.** Du hast bestätigt, dass Eintragsarten fehlen, aber nicht welche. Ich habe Training planen, Krank oder verletzt und Medikamente als Zeilen aufgenommen (im Mockup mit „Vorschlag“ markiert). Bitte streichen oder ergänzen.

Oben statt eines Hinweistextes ein kleiner Fortschrittsring („4 von 7 Einträgen“).

**Erfassen = Blatt.** Tipp auf die Zeile öffnet ein Blatt mit einer Aufgabe:
| Eintrag | Element im Blatt |
|---|---|
| Check-in (Energie, Schlaf, Stimmung) | **5 Segmente** mit Ziffer, Wort rechts, Enden beschriftet. Ersetzt den Schieberegler. |
| Getränke | Icon-Kacheln (Glas, Flasche, Groß, Kaffee, Tee, Alkohol), ein Tipp trägt ein, „Rückgängig“ 5 s, Uhrzeit nur über „Uhrzeit ändern“ |
| Gewicht | große Zahl mit −/+ in 0,1 kg, letzter Wert vorbelegt, Trend darunter, kein Ziel |
| Training | Chips für Sportart und Dauer (15 · 30 · 45 · 60 · 90 · Andere …), Anstrengung als Segmente |
| Symptome | Auswahl mit „Passt zu jetzt“ zuerst, danach Stärke leicht · mittel · stark je gewähltem Symptom |
| Blutung | 5 Segmente, Eisprung-Zeichen nur im Fenster |
| Gewohnheiten, Medikamente | Haken in einer Liste, Sauna-Details im selben Blatt |

Speichert immer sofort, kein Speichern-Knopf in der Übersicht. Am Seitenende leise „✓ Alles gespeichert“. Zahlen- und Zeitfelder entfallen bis auf „Andere …“ und die Medikamentenmenge, die du selbst einträgst.

## 4. Umsetzung im Repo (Rolle Oberfläche, keine Migration)
Alles nach dem Prompt `docs/prompt-designkonzept.md`, ein Zweig, wenige Pushes, ein PR je Paket.

1. **Paket A – Fundament** (`app/globals.css`, `components/ui/`): Variablen für Schriftstufen, Abstände, Radien, Schatten. Icon-Komponente `Icon` mit der Familie. Bausteine `ErfassenZeile`, `ErfassenGruppe`, `SegmentWahl`, `ChipWahl`, `Schrittwahl`, Blatt auf Basis von `EditSheet`. Pillen-Varianten auf eine Familie zusammenführen. Noch keine Seite umgebaut, daher risikoarm.
2. **Paket B – Check-in und Tagebuch-Übersicht:** `CheckinCard` auf Segmente, `StufenRegler` entfällt, `TagebuchView` auf Zeilen und Gruppen, Symptome, Blutung, Gewohnheiten ins Blatt.
3. **Paket C – Getränke, Training, Gewicht:** `DrinkSection`, `TagTraining`, Gewicht aus `BodySection` ins Tagebuch (Gesundheit › Körper zeigt weiter den Verlauf).
4. **Paket D – Rest der App angleichen:** Textzeichen durch Icons ersetzen, übrige Schriftgrößen, Radien und Abstände auf die Skala ziehen, Zustände nachziehen, danach die vorgeschlagenen Zeilen (Training planen, Krank oder verletzt, Medikamente).
5. **Später, nur nach Entscheidung:** native Hülle für echte Haptik.

Reihenfolge: A → B → C → D. Nach B sieht man schon den Unterschied.

## 5. Annahmen und offene Punkte
- Dunkel bleibt, Farbsystem „Nacht“ unverändert, nur sauberer angewandt.
- Referenz-Apps dienen der Haltung (ruhig, viel Luft, eine Farbe pro Bereich), nicht dem Nachbau.
- **Entschieden von Dodo (2.12.):** 1) Die drei vorgeschlagenen Eintragsarten (Training planen, Krank oder verletzt, Medikamente) passen. 2) Das Designsystem gilt für die ganze App (Paket D gehört dazu). 3) Native Hülle für Haptik: später prüfen, bis dahin nur Bewegungen.
- **Nächster Schritt:** Freigabe zum Bauen, dann Paket A als Entwurfs-PR mit Kürzel `[OF]`.
