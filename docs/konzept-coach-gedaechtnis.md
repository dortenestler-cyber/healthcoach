# Coach mit Gedächtnis und Ursachen-Erkennung (Entwurf, 13.12.2026)

Stand: umgesetzt im Entwurfs-PR (13.12.). Mockup im Projektordner `coach-gedaechtnis/`. Abweichungen vom Entwurf: keine Menge („2 Gläser“) im Banner, „dreimal weggewischt“ und „Schluss am nächsten Morgen“ noch nicht gebaut, Versuche nur als Anzeige.

## Ausgangslage (was es schon gibt)
- Der Coach ist ein Chat. Er bekommt bei jeder Frage eine frische Zusammenfassung (`lib/coachContext.ts`) und die letzten 12 Nachrichten. Danach weiß er nichts mehr.
- Hinweise (`coach_hinweise`, Banner, Karte auf Heute) kommen von der Funktion `push` nach festen Regeln. Ob sie dir geholfen haben, wird nicht gespeichert.
- Den Muster-Motor gibt es schon: `lib/muster.ts` (Test nach Fisher, Korrektur für viele Vergleiche) und `lib/habitStats.ts` (Nacht nach einer Gewohnheit, mit und ohne, je Zyklusphase). Eigene Bereiche je Wert: `lib/baseline.ts`.
- Was fehlt: Der Motor zeigt Muster auf Seiten, aber niemand verbindet **heute** (Schlaf 64) mit **gestern** (2 Gläser Alkohol) und sagt es dir. Und nichts bleibt hängen.

## Idee in drei Teilen

### 1. Warum? (Ursachen-Erkennung, rechnet die App, keine KI)
Weicht ein Wert deutlich von deinem Bereich ab (Schlaf, HRV, Ruhepuls, Erholung, Stress), schaut die App, was am Vortag anders war. Kandidaten:
Alkohol, Koffein nach 14 Uhr, Sauna, wenig getrunken, schwerer oder später Trainingstag, Stress am Nachmittag, Hitze, Symptome am Abend, Krankheitsbeginn, **Zyklustag** (zweite Hälfte hat bei dir einen eigenen Bereich).

Jeder Kandidat bekommt eine von drei Stufen, alles aus deinen Daten:
| Stufe | Bedingung | Wirkung |
|---|---|---|
| wirkt bei dir | mindestens 5 Nächte mit, Test bestanden, gleiche Richtung | wird als Grund genannt |
| zu früh | Kandidat war gestern, aber weniger als 5 Nächte mit | steht in der Liste, ohne Urteil („zeigt sich nach 5 Nächten“) |
| kein Unterschied | genug Nächte, kein Unterschied | grau, wird nicht genannt |

- Zyklus wird **mitgerechnet**: Der Vergleich „mit und ohne Alkohol“ läuft innerhalb derselben Phasengruppe, sonst würde die zweite Zyklushälfte den Alkohol schlechter aussehen lassen. Der Zyklustag kann auch selbst ein Grund sein, weil dein Bereich dort tiefer liegt.
- Mehrere Gründe: höchstens zwei nennen, der stärkste zuerst. Nie mehr, als die Daten tragen.
- Wo es erscheint: (a) Coach-Banner am Morgen, wenn ein Wert deutlich unter dem Bereich liegt und es mindestens einen Grund gibt, (b) Karte „Was gestern anders war“ auf den Detailseiten (Schlaf, Erholung, HRV …), (c) Knopf „Warum?“ am Banner öffnet die Detailseite.
- Gibt es keinen Grund, sagt der Coach nichts. Er erfindet keinen.

### 2. Reagieren beim Eintragen
Trägst du Alkohol, Sauna, Koffein nach 14 Uhr, spätes Training oder ein Symptom ein, prüft die App, ob es **ein eigenes Muster** dazu gibt. Nur dann kommt ein kurzer Banner (Sage-Glas, wie die bestehenden Coach-Banner): „Danach lag deine HRV in 6 von 7 Nächten unter deinem Bereich.“
- Ohne eigenes Muster bleibt es still. Keine allgemeinen Ratschläge, kein Mahnen.
- Ruhiger Ton wie bisher: kein Druck, kein Verbot. Keine Dosierungen, keine Diagnosen.
- Am nächsten Morgen schließt der Coach den Kreis („Nacht war wie erwartet“ oder „diesmal nicht“). Das füttert wieder das Muster.

### 3. Gedächtnis
Ein kleines Notizbuch, das der Coach bei Anfragen mitliest und das du ansehen kannst: **Coach › Gedächtnis** (neuer Reiter neben Chat und Hinweise, Auswahl in Schiefergrau).

Vier Arten von Einträgen:
- **Muster**: bestätigte Zusammenhänge mit Grundlage („7 Nächte, deutlich“). Werden bei jedem Neurechnen geprüft und gehen auf „ruhend“, wenn sie nicht mehr stimmen.
- **Reaktion**: wie du auf Hinweise reagierst (dreimal weggewischt → seltener, „Stimmt nicht“ → 60 Tage Ruhe für diesen Zusammenhang, „Hilfreich“ → bleibt).
- **Versuch**: was du ausprobierst, mit Verlauf (aus dem Konzept Selbstversuch).
- **Von dir**: Sätze, die du im Chat oder hier selbst festhältst („Sauna ist bei mir kein Grund“).

Regeln:
- Jeder Eintrag hat Datum und Grundlage. Du kannst **bestätigen, „Stimmt nicht“ oder vergessen**. Vergessen löscht wirklich.
- Der Coach bekommt höchstens 12 kurze Zeilen mit (rund 300 Token), die zum Anlass passen. Rohdaten und Tagebuchtexte gehen weiterhin nicht mit.
- Die KI **schreibt keine Muster ins Gedächtnis**. Muster und Reaktionen kommen aus Rechenregeln; nur „Von dir“ entsteht aus deinen Worten, mit Bestätigung vor dem Speichern.
- Medikamente und Mengen stehen nicht im Gedächtnis.

## Wo die KI ins Spiel kommt
- Die Gründe und Zahlen stehen vorher fest. Die KI formuliert nur, wenn du auf „Frag den Coach“ tippst (Chat bekommt das Gedächtnis und die Gründe von heute mit) und kann so auf „Und was sagt das für heute?“ antworten.
- Banner sind feste Sätze aus der App, kosten nichts und gehen auch ohne Netz und bei ausgeschaltetem Coach.
- Die KI darf nur Zahlen nennen, die in den Gründen stehen.

## Migration nötig?
- **Teil 1 und Teil 2: nein.** Alles liegt in der App (`lib/ursachen.ts`, Karte, Banner über die vorhandene Tabelle `coach_hinweise` mit neuer Art `ursache`, dort ist `art` nur Text). Die Reaktionen („Stimmt nicht“, „Ok“) liegen vorerst in `settings.data`.
- **Teil 3: ja, eine Migration.** Neue Tabelle `coach_gedaechtnis` (Art, Schlüssel, Text, Grundlage, seit, zuletzt bestätigt, Status aktiv/ruhend/vergessen, Rückmeldung), Zugriffsschutz pro Konto, dazu eine Spalte `reaktion` in `coach_hinweise`. Außerdem ein Update der Funktion `coach` (liest das Gedächtnis). **Beides erst nach deiner Freigabe**, die Migration schreibt die Daten-Rolle.

## Umsetzung in Schritten (je ein Pull Request, gebündelt)
1. **Ursachen-Motor und Karte „Was gestern anders war“** (nur Oberfläche, keine Migration): `lib/ursachen.ts`, Karte auf den Detailseiten, Zyklus in der Rechnung.
2. **Morgen-Banner „Warum?“ und Reaktion beim Eintragen** (Oberfläche, vorhandene Tabelle): Banner bei Abweichung, Banner beim Eintragen nur mit eigenem Muster, „Stimmt nicht“ vorerst in den Einstellungen.
3. **Gedächtnis** (Migration und Funktion, wartet auf Freigabe): Tabelle, Reiter in Coach, Gedächtnis im Chat, Rückmeldungen steuern die Häufigkeit.
4. Später: Versuche (Punkt „Versuch“) und Wochenrückblick, der das Gedächtnis nutzt.

## Was ehrlich offen bleibt
- Mit wenigen Nächten sind Muster dünn. Deshalb die Grenze von 5 Nächten und die Stufe „zu früh“. Bei Alkohol dauert das bei dir vielleicht Wochen.
- Garmin liefert Schlaf und HRV ab dem Aufwachtag. Alkohol am Abend wird der Nacht danach zugeordnet, wie schon in `habitStats.ts`.
- Es bleibt ein Zusammenhang, kein Beweis. Das steht in der Rechnung, nicht als Satz in der App.

## Entscheidungen von Dodo (13.12.)
1. Morgen-Banner: immer, wenn es einen Grund gibt.
2. „Wirkt bei dir“ ab 5 Nächten.
3. Reaktion beim Eintragen: bei allen (Alkohol, Sauna, Koffein, Training, Symptome), weiter nur mit eigenem Muster.
4. „Von dir“-Einträge auch direkt aus dem Chat („Merk dir: …“), mit Bestätigung vor dem Speichern.
Freigabe zum Bauen steht noch aus.
