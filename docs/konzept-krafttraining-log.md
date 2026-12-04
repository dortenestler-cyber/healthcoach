# Training übernehmen und Krafttraining loggen · Konzept

Stand 4. Dez 2026. Nur Konzept, nichts gebaut. Mockup: `mockup.html` / `mockup.png` im selben Ordner (Beispieldaten).

## 1. Import aus anderen Apps

### Was es am Markt gibt (recherchiert, Quellen unten)
| App | Export | Hinweis |
|---|---|---|
| Strong | CSV (iOS/Android) | De-facto-Standard. Eine Zeile pro Satz. Spalten laut Drittvorlage: Date, Workout Name, Duration, Exercise Name, Set Order, Weight, Reps, Distance, Seconds, Notes, Workout Notes, RPE. Keine offizielle Spezifikation gefunden; Einheit nicht in der Datei, Superset nicht abgebildet. |
| Hevy | CSV (getrennt: Trainings / Körpermaße) | Importiert selbst nur Strong-CSV (englisch). Spalten des Hevy-Exports konnte ich nicht belegen. |
| JEFIT | Exportfunktion vorhanden | Format nicht belegt. |
| Fitbod | kein belegter Export | Format nicht belegt, ggf. nur über Drittwerkzeuge. |
| Garmin | FIT-Datei je Aktivität | Übungen, Sätze, Wiederholungen stecken nur so drin, wie die Uhr sie erkannt hat. Nachträgliche Korrekturen in Garmin Connect stehen nicht in der FIT-Datei. Aus Connect-IQ-Apps lassen sich laut Entwicklerberichten keine nativen Satz-Daten nach Connect schreiben (Einzelberichte, nicht offiziell). |

Die Planstruktur ist überall gleich: **Einheit (Datum, Name, Dauer) → Übung → Satz (Gewicht, Wdh., optional RPE, Distanz/Zeit, Notiz)**. Vorlagen („Routinen“) gibt es als Export nur selten; aus Verlaufsdaten lassen sie sich ableiten.

### Vorschlag
1. **Hauptweg für dich: Screenshots aus Bevel (siehe 3b).** Sonst als Ein Importweg: Strong-CSV (deckt auch Hevy-Import-Dateien und viele Konverter ab). Zweiter Weg: **allgemeine CSV mit Spaltenzuordnung** (Spalte → Feld wählen) für JEFIT und alle anderen. Zu Beginn mit deiner echten Datei prüfen, weil die Spalten nicht offiziell belegt sind.
2. **Text/Screenshot als Auffangnetz**: Plan einfügen oder fotografieren, der Coach (Claude) liest ihn in eine Vorlage. Immer mit Vorschau, nie ungeprüft speichern. Hier geht Inhalt an die Claude-API, nur der Plantext, nichts sonst.
3. **Garmin-Verlauf** läuft über die vorhandene Garmin-Anbindung; Sätze nur, wenn die Uhr sie liefert. Kein Ersatz für eigenes Loggen.
4. **Übungsbibliothek**: eigene Liste mit Name, Gerät (Kettlebell, Langhantel …), Muskelgruppe und **Aliasnamen** (englisch/deutsch, „Romanian Deadlift“ = „Rumänisches Kreuzheben“). Zuordnung beim Import: exakter Treffer automatisch, ähnlicher Name als Vorschlag, sonst „neu anlegen“. Die Zuordnung wird gemerkt, beim nächsten Import ist sie schon da.
5. **Ablauf** (siehe Mockup B): Quelle → Übungen zuordnen (nur offene Fälle zeigen) → Vorschau (Zahl der Einheiten, Zeitraum, Einheit kg/lb, Doppelte überspringen) → übernehmen. Daraus entstehen Verlauf, Bestwerte, Vorbelegung und auf Wunsch Vorlagen.
6. Import in Supabase mit Rückgängig (ein Import = eine Charge, löschbar).

### Rechtliches und Datenschutz
Es sind deine eigenen Trainingsdaten, die du aus den Apps exportierst (Auskunfts- und Übertragbarkeitsrecht nach DSGVO Art. 15/20). Wir lesen nur die Datei, die du selbst hochlädst; keine Zugangsdaten anderer Apps, kein Scraping. Speicherung wie alles andere in Supabase EU mit Zugriffsschutz pro Konto. Nur beim Text-/Screenshot-Import geht Plantext an die Claude-API.

## 2. Krafttraining auf dem iPhone loggen

### Prinzipien aus etablierten Apps (Strong, Hevy)
Eine Zeile pro Satz, Werte **vorbelegt vom letzten Mal**, ein Tipp zum Abhaken, Pausentimer startet beim Abhaken, Notizen je Übung und Einheit, Rekorde sichtbar. Das übernehmen wir und lassen alles weg, was beim Training stört.

### Entwurf (Mockup A)
- **Laufende Einheit**: eine Übung groß im Fokus, Sätze als Tabelle (kg, Wdh., RPE), Satz abhaken, darunter „Danach“. Ausgewählte Zelle in Schiefergrau/Slate, keine Ansichts-Chips.
- **Eingabe mit einer Hand**: eigener Tastenblock unten (Daumenzone) statt iOS-Tastatur. Schnellknöpfe −2/+2 und „wie Satz 2“, Pfeile springen zum nächsten Feld. RPE nur, wenn du es einschaltest.
- **Pausentimer**: startet beim Abhaken, Ziel aus Plan/Standard pro Übung, Fortschrittsbalken.
- **Bezug zum Coach-Plan**: Einheit startet aus dem Plan-Tag; Übungen und Zielwerte kommen aus der Vorlage; Abweichungen werden gespeichert, nicht überschrieben.
- **Abschluss**: Dauer, Volumen, Sätze, Ø RPE, Rekorde; Puls und Kalorien von der Uhr dazu, sobald Garmin die Aktivität synchronisiert (Zuordnung über Zeitfenster). Der RPE aus den Sätzen fließt in Belastung und Intensität ein; die Uhr liefert das Herz-Kreislauf-Signal.
- Entwurf wird laufend lokal gespeichert, damit nichts verloren geht, wenn die App geschlossen wird.

### Ehrlich: Grenzen als iPhone-Web-App (PWA)
Quellen: firt.dev (Stand Okt 2026), WebKit-Bug 254545.
- **Bildschirm wach halten**: Wake Lock geht in installierten Web-Apps ab iOS 18.4. Sicher nutzbar, aber nach Wechsel in eine andere App muss er neu angefordert werden.
- **Haptik/Vibration**: Vibration API wird auf iOS nicht unterstützt. Kein Vibrieren zum Pausenende. Ersatz: Ton und Farbwechsel.
- **Hintergrund-Timer**: Es gibt keine Hintergrund-APIs (Background Sync/Fetch nicht unterstützt). Bei gesperrtem Bildschirm läuft JavaScript nicht verlässlich. Lösung: Timer als **Endzeit** speichern, nicht als Zählung, damit er beim Zurückkehren stimmt. Pausen-Ende per **Web-Push** wäre möglich (ab iOS 16.4, installierte App), braucht aber Server-Push; erst als Ausbaustufe. Ton im Hintergrund nicht belegt.
- **Garmin-Uhr als Eingabegerät**: Satzdaten aus eigener Connect-IQ-App landen laut Berichten nicht als native Sätze in Connect. Daher Loggen am Handy, Uhr nur für Puls.
- Offline im Studio (schlechter Empfang): eigene Warteschlange nötig, bisher nicht in der App.

## 3. Puls nachträglich von Garmin, ohne Doppelungen

Entscheidung: Die App bleibt eine **Web-App**. Es gibt **keinen Live-Puls** im Training (kein Bluetooth, keine native Hülle). Du loggst Sätze in der App und zeichnest parallel mit der Garmin-Uhr auf. Der Puls kommt hinterher aus Garmin.

### Eine Einheit statt zwei
Im Trainingsverlauf soll es **eine** Einheit geben: das Log liefert die Übungen, Garmin liefert Puls, Zonen, Dauer, Kalorien.

**Abgleich (automatisch, sobald die Garmin-Aktivität synchronisiert ist):**
1. Kandidaten: Garmin-Aktivitäten vom Typ **Kraft** (bei Garmin evtl. auch „Cardio“/„HIIT“, wenn du anders gewählt hast) am selben Tag.
2. **Überlappung der Zeitfenster**: Das Log hat Start (erster Tipp) und Ende (Beenden). Treffer, wenn sich beide Fenster zu mindestens 50 % der kürzeren Dauer überlappen. Zeitzonen und Uhrabweichung berücksichtigen (Toleranz ca. 15 min).
3. **Treffer** → die Einheit wird verknüpft: Anzeige als ein Eintrag „Kettlebell · Unterkörper“ mit Sätzen aus dem Log und Puls aus Garmin. **Dauer und Kalorien aus Garmin**, Volumen und Sätze aus dem Log.
4. Die Garmin-Aktivität bleibt als Rohdatensatz gespeichert, wird aber im Verlauf **nicht mehr einzeln gelistet** (Verknüpfungsfeld an der Einheit).

**Sonderfälle:**
- **Kein Treffer** (Uhr nicht gestartet / Sync fehlt): Einheit steht nur mit Log da, Hinweis „Puls folgt, wenn Garmin synchronisiert hat“; später erneut prüfen (beim nächsten Garmin-Abruf). Garmin-Aktivität ohne Log: bleibt eigene Einheit (wie heute), mit Knopf „Satzdaten ergänzen“.
- **Zwei Garmin-Aktivitäten im Fenster** (Uhr zwischendurch gestoppt): beide verknüpfen und Puls zusammensetzen, wenn sie das Log-Fenster zusammen überdecken; sonst die mit der größten Überlappung nehmen und die andere als eigene Einheit lassen. Immer als Vorschlag zur Bestätigung markieren.
- **Mehrere Logs, eine Garmin-Aktivität** (z. B. Training in zwei Teilen): Zuordnung nach Überlappung, Rest bleibt unverknüpft.
- **Falsche Zuordnung**: In der Einheit „Garmin trennen“ (Aktivität wird wieder eigene Einheit) und „Mit Garmin-Aktivität verbinden“ (Liste der Aktivitäten des Tages zur Auswahl). Manuelle Entscheidungen werden nie vom Automatismus überschrieben.
- Das Verknüpfen ist rückgängig machbar; es werden keine Rohdaten gelöscht.

### Belastung und Intensität: nicht doppelt zählen
- Eine verknüpfte Einheit zählt **einmal**. Grundlage für Belastung ist die **Garmin-Aktivität** (Puls-basiert, wie bisher), das Log ergänzt nur Anstrengung (1–10) und Volumen als Zusatzsignal.
- Regel in der Berechnung: pro Einheit-ID genau ein Beitrag; verknüpfte Garmin-Aktivität wird aus der Summenliste ausgeschlossen. Beim Trennen wird neu gerechnet.
- Ohne Garmin-Treffer berechnet sich die Belastung vorläufig aus Dauer × Anstrengung des Logs, markiert als „vorläufig“, und wird nach dem Abgleich durch die Garmin-Werte ersetzt (nicht addiert).
- Bestehende Garmin-Einheiten im Verlauf bleiben unverändert; nur wenn ein Log dazukommt, werden sie verknüpft. Eine Migration verknüpft keine alten Einheiten ohne Log.
- Datenbank: Feld für Verknüpfung (Log-Einheit ↔ Garmin-Aktivität), Zustand (automatisch/bestätigt/manuell) – Migration, wartet auf Freigabe.

### So erscheint der Puls im Entwurf
Mockup 3 (nach dem Training): „Puls folgt“, sobald Garmin da ist. Mockup 4: **zusammengeführte Einheit** mit Zeit in Zonen, Puls je Satz (aus Zeitstempeln der Sätze, nur so genau wie die Garmin-Pulsmessung), Erholung in der Pause. Dazu „Garmin trennen“.

## 3b. Antworten auf deine Rückmeldungen (4. Dez)

### Bevel-Pläne: Screenshot wird der Hauptweg
Bevel bietet nach meiner Recherche **keinen Export** von Trainingsplänen an. Die Anfrage „Export Data“ steht auf „planned (tbd)“ ohne Termin (728 Stimmen); Nutzer fordern dort Export „beyond the default image“, Pläne gibt es also bisher nur als Bild (Nutzerlesart, keine Aussage von Bevel). Quelle: https://feedback.bevel.health/feature-requests/p/export-data
Ablauf (Mockup B1/B2):
1. Mehrere Screenshots pro Plan auswählen (ein Plan, ein Tag oder eine Woche je Bild).
2. Der Coach liest Übungen, Sätze, Wiederholungen, Gewichte und Pausen aus und bringt sie in eine Vorlage. Nur die Bilder gehen an die Claude-API, sonst nichts.
3. **Prüfen vor dem Speichern**: Zeile für Zeile gelesener Wert, unsichere Stellen markiert, jede Zeile antippbar zum Korrigieren. Gleiche Übungen werden den Namen aus deiner Bibliothek zugeordnet (Alias, gemerkt).
4. Erst nach „Übernehmen“ entsteht die Vorlage. Das Original-Bild bleibt als Anhang zur Vorlage hängen, falls etwas unklar war.
Bevel-Verlaufsdaten kämen alternativ über Apple Health (nicht geprüft, hier nicht empfohlen); die Pläne lesen wir aus Bildern.

### RPE in einfachen Worten
RPE = „Rate of Perceived Exertion“, also **wie anstrengend sich ein Satz angefühlt hat, auf einer Skala von 1 bis 10**. 10 = nichts ging mehr, 9 = eine Wiederholung wäre noch gegangen, 8 = zwei, 7 = drei, 6 oder weniger = leicht. Gleiche Idee wie „Wiederholungen in Reserve“ (RIR).
Vorschlag: In der App heißt es **„Anstrengung“**. **Standard: eine Frage pro Einheit am Ende** („Wie anstrengend war das Training? 1–10“), optional je Übung. Pro Satz nur, wenn du es in den Einstellungen anschaltest. So stört es beim Training nicht.

### Kettlebell: kg und Paare
- Gewicht immer in **kg**. Je Übung ein Schalter **„Paar“ (2 Kettlebells)**.
- Beim Paar erfasst du das Gewicht **einer** Kettlebell (2 × 16 kg), das Volumen rechnet mit beiden (32 kg).
- Steht im Plan „2 × 16“, wird das beim Screenshot-Import automatisch als Paar erkannt.

### Coach schlägt Gewichte vor, abgestimmt auf den Zyklus
Nur als **Vorschlag mit sichtbarer Begründung** („Warum?“ klappt Zeilen auf), du kannst ihn mit einem Tipp übernehmen oder ändern. Keine Diagnose, keine Medikamentenmengen, keine festen Regeln.
**Grundlage ist dein eigener Verlauf, der Zyklus ist nur eine Gewichtung.** Studienlage dazu: Eine Meta-Analyse (22 Studien, 433 Frauen) fand kleine bis mittlere Unterschiede bei Maximalkraft über die Zyklusphasen, am wenigsten günstig die frühe Follikelphase; die Autoren stufen die Evidenz aber als **niedrig** ein (kleine Studien, ungenaue Phasenbestimmung, starke Streuung; Niering et al. 2024). Deshalb kein starres Phasenschema.
Eingänge, in dieser Gewichtung:
1. **Letzte Einheiten**: geschaffte Wiederholungen, Anstrengung, Pausen. Schafft sie 2 × in Folge das Ziel bei Anstrengung ≤ 8 → kleine Steigerung (z. B. nächste Kettlebell-Stufe). Verfehlt → gleich bleiben.
2. **Erholung heute**: Readiness, Schlaf, HRV und Ruhepuls im Vergleich zu deinem Normalwert.
3. **Symptome und Krankheit/Verletzung**: Warnzeichen oder Verletzung der Körperstelle → keine Steigerung, Hinweis auf Abklärung.
4. **Zyklus**: Phase und Zyklustag aus der App. Wir lernen **aus deinen eigenen Daten**, ob du in bestimmten Phasen mehr oder weniger schaffst (gleiche Übung, gleiche Anstrengung, über mehrere Zyklen). Erst mit genug Daten (z. B. ab 3 Zyklen) fließt das als Hinweis ein („in der späten Lutealphase lagen deine Sätze meist ~1 Stufe niedriger“). Vorher steht nur: „Zyklus noch nicht berücksichtigt“.
5. **Puls aus Garmin (nachträglich)**: Erholung in den Pausen und Puls bei gleichem Gewicht aus früheren, verknüpften Einheiten. Höher als sonst → eher halten statt steigern.
Ausgabe: ein Satz im Training („2 × 16 kg, 10 Wdh. halten“) plus Begründung („Lutealphase Tag 24, Erholung niedrig, Pulsabfall langsamer als sonst“). Der Coach-Trainingsplan bleibt die Quelle der Ziele; der Vorschlag verändert nur das Gewicht des Tages.
Offen zu entscheiden: Wie stark soll der Zyklus gewichten (nur Hinweistext oder direkt das Gewicht verschieben)? Mein Vorschlag: zuerst nur Hinweistext, Verschiebung nach Auswertung deiner Daten.

## 3c. Pausentimer: Signalton und Benachrichtigung

Kurz: **Ton bei offener App ja, Push bei gesperrtem Bildschirm nur mit dem noch offenen Push-Weg, Vibration nein.**

| Fall | Geht? | Hinweis |
|---|---|---|
| **Ton bei offener App** | ja | Browser spielen Ton erst nach einer Nutzeraktion; der Tipp auf „Satz abhaken“ zählt. Ton vorher laden. Timer als **Endzeit** speichern, Ton beim Erreichen der Endzeit. |
| **Stumm-Schalter** | nicht recherchiert | Nach meinem Kenntnisstand (nicht belegt) richtet sich Web-Ton am iPhone nach Stumm-Schalter und Lautstärke. Das wäre am Gerät zu testen; nur ein Ton ist ohnehin keine verlässliche Meldung. |
| **Bildschirm gesperrt / andere App im Vordergrund** | Ton eher nein | Die Web-App läuft dann nicht verlässlich weiter (keine Hintergrund-APIs, siehe Abschnitt 2). Quelle: https://firt.dev/notes/pwa-ios/ |
| **Web-Push zur Endzeit** | ja, mit Aufwand | Web-Push gibt es auf iOS ab 16.4, **nur für installierte Home-Bildschirm-Apps**, nach Erlaubnis. Das Signal kommt vom Server: beim Abhaken legt die App die Endzeit an, eine Supabase-Funktion (pg_cron/Edge Function, nicht Vercel-Cron) sendet zur Endzeit den Push. Push ist im Projekt **noch offen**; der Pausen-Push wäre ein zusätzlicher Auslöser auf demselben Weg. Verzögerungen von einigen Sekunden sind möglich. |
| **Lokale Benachrichtigung** | nur bei laufender App | Web-Notifications laut firt.dev ab 16.4, aber ohne Hintergrund-Timer löst nichts zuverlässig aus. Kein eigener Weg ohne Push. |
| **Vibration** | nein | Vibration API auf iOS nicht unterstützt. |

**Empfehlung:**
1. Zuerst: **Ton + Farbwechsel + Wake Lock** bei offener App, mit Endzeit-Timer. Ton wählbar (aus, leise, laut) und Pause pro Übung einstellbar. Kostet fast nichts und deckt „Handy liegt entsperrt neben mir“ ab.
2. Dann: **Push zur Endzeit**, sobald Push in der App steht (ein Auslöser mehr, Schalter in den Einstellungen, Standard aus).
Im Mockup 1 steht in der Pause-Karte „Ton an“.

## 3d. Übungs-Piktogramme (Frage vom 4. Dez)

**Machbar, ohne Fremdbilder.** Je Übung eine schlichte Figur als SVG im App-Look (Slate-Blau, Kettlebell heller), in zwei Positionen (z. B. Start und Unten). Tippen auf die Übung öffnet ein Blatt mit der Figur, den Muskelgruppen und dem letzten Mal. Mockup C zeigt Goblet Squat, Kettlebell Swing und Liegestütz.
- **Quelle und Lizenz:** Die Figuren zeichne ich selbst als Koordinaten (Gelenkpunkte), also eigenes Werk ohne Lizenzfragen. Bilder und Videos aus Bevel, Strong, Hevy & Co. übernehme ich **nicht** (Urheberrecht). Freie Übungsdatenbanken käme nur nach Prüfung der Lizenz in Frage; das habe ich nicht geprüft.
- **Umsetzung:** Eine Komponente `UebungsBild` zeichnet aus Gelenkpunkten Linien, Farben aus den Variablen der App. Neue Übungen bekommen eine passende Grundfigur (Kniebeuge, Beugen, Drücken, Ziehen) oder zunächst nur das Gerätesymbol; weitere Figuren kommen nach Bedarf dazu. Kein Bedienhinweistext, nur Name, Positionen, Muskelgruppen.
- **Aufwand:** klein bis mittel, etwa 5–10 Figuren pro Tag Arbeit abhängig von Feinheit. Die ersten Figuren sind bewusst einfach; Feinschliff nach deinem Eindruck.
- **Grenzen:** Strichfiguren zeigen Haltung, keine Technikanleitung. Bei Verletzung/Schmerz weiter auf ärztliche Abklärung verweisen, keine Korrekturhinweise.

### Update 4. Dez: Figuren im Stil der Körperkarte
Auf Wunsch tragen die Figuren denselben Look wie die Silhouette der Körperkarte (Gesundheit): Schiefergrau-Verlauf (`--figur-*`), feiner Rand, Haar, zarter Schimmer. Die Körperkarte selbst ist eine starre Vorder-/Rückansicht und lässt sich nicht in Posen bringen, deshalb sind die Posen neu gebaut, im selben Stil. Die beteiligten Muskelgruppen sind dezent hell markiert (Slate-Blau statt Amber, weil Amber bei dir Beschwerden bedeutet).

## 4. Empfehlung und Reihenfolge
1. Logging mit Übungsbibliothek, Vorbelegung, Kettlebell-Paaren, Pausentimer (Endzeit, Ton), Wake Lock, lokaler Entwurf.
2. Screenshot-Import aus Bevel mit Prüfen und Korrigieren, danach Strong-CSV und Text.
3. Abgleich mit Garmin (Abschnitt 3) zusammen mit Belastung/Intensität, bevor Logs im Verlauf erscheinen, damit nie Doppelungen entstehen.
4. Gewichtsvorschlag erst mit Hinweistext, Zyklus-Gewichtung später aus deinen Daten.
5. Später: Push zum Pausenende.
Datenbank: neue Tabellen (Übungen, Aliase, Einheiten, Sätze, Vorlagen, Verknüpfung zu Garmin) → Migration, wartet auf deine Freigabe.

## 5. Offene Fragen an Dodo
1. Zyklus beim Gewichtsvorschlag: nur Hinweistext (mein Vorschlag) oder direkt das Gewicht verschieben?
2. Garmin-Aktivitätstyp bei Kraft: nutzt du „Kraft“ oder manchmal „Cardio/HIIT“? (Der Abgleich prüft beides.)
3. Soll das Verknüpfen immer automatisch laufen oder bei Unsicherheit nachfragen? (Vorschlag: automatisch bei klarem Treffer, sonst Rückfrage.)

## Quellen
- Hevy-Hilfe, Strong-CSV importieren: https://help.hevyapp.com/hc/en-us/articles/38001424401943
- Strong-CSV-Vorlage (Drittanbieter RepStack): https://repstack.pages.dev/tools/strong-csv-template/
- Setgraph, Vergleich Export-Möglichkeiten (Anbieterartikel): https://setgraph.app/articles/best-workout-tracking-apps
- Garmin-Daten Krafttraining (Nutzerberichte): https://forum.intervals.icu/t/pulling-strength-workout-exercise-sets-reps-weight-from-garmin/123171 und https://forums.garmin.com/developer/connect-iq/f/discussion/441539/
- iOS-PWA-Fähigkeiten: https://firt.dev/notes/pwa-ios/ und https://bugs.webkit.org/show_bug.cgi?id=254545
- Bevel Export-Wunsch: https://feedback.bevel.health/feature-requests/p/export-data
- Zyklus und Maximalkraft, Meta-Analyse (Niering et al. 2024): https://pmc.ncbi.nlm.nih.gov/articles/PMC10818650
