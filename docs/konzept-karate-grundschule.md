# Konzept: Karate-Grundschule (Kihon) zum Üben

Stand: 4.12.2026 · Status: **Entwurf-PR, am 4.12. von Dodo freigegeben** (DKV Shotokan, Ziel 5. Kyu passt; Startliste reicht; Üben **ohne Wochenziel**) · Mockup: Projektordner `karate-grundschule/`

## Lesart
„Grundschule“ = Kihon, die Grundtechniken. Die App hat schon das Prüfungsprogramm (DKV Shotokan, 5.–1. Kyu, Stufen offen · übe ich · sitzt) und „Heute üben“. Es fehlt die **Technikschule**: jede Grundtechnik einzeln sehen (Figur in Phasen), erklärt und gezielt üben. Stil und Gürtel müssen nicht neu erfragt werden: DKV Shotokan und Ziel-Kyu stehen in den Einstellungen.

## Aufbau
- **Ort**: Training › Karate, neue Karte „Grundschule“ (Heute-Auswahl, Streifen mit Figuren, „Üben starten“, „Alle ansehen“).
- **Gruppen** (je eine zur Zeit, wie das Programm): Stände · Stöße · Abwehr · Tritte · Bewegung (Hikite, Kamae, Drehung, Yori-ashi).
- **Reihenfolge**: nach Kyu. Zuerst alles für den 5. Kyu, die Techniken späterer Grade sind sichtbar, aber grau („ab 3. Kyu“).
- **Technik-Blatt** (Tipp auf eine Zeile): japanischer Name, deutsche Erklärung, Figur in 3 Phasen (Ausgangsstand · Ausführung · Ende), drei Merkpunkte, Stufe, Notiz.
- **Japanische Begriffe** immer mit deutscher Erklärung („Gyaku-zuki – Gegenstoß“), Kürzel wie im Prüfungsprogramm.

## Erste Liste (27 Techniken, 5.–4. Kyu zuerst)
- Stände: Zenkutsu-dachi (Vorwärtsstand), Kokutsu-dachi (Rückwärtsstand), Kiba-dachi (Reiterstand), Sanchin-dachi, Neko-ashi-dachi (ab 2. Kyu), Sochin-dachi (ab 2. Kyu)
- Stöße und Schläge: Oi-zuki, Gyaku-zuki, Kizami-zuki, Shuto-uchi, Uraken, Empi
- Abwehr: Age-uke, Soto-ude-uke, Uchi-ude-uke, Gedan-barai, Shuto-uke, Morote-uke
- Tritte: Mae-geri, Mawashi-geri, Yoko-geri (keage, kekomi), Ushiro-geri, Ura-mawashi-geri
- Bewegung: Hikite, Kamae, Drehung (Mawate), Yori-ashi
Die Namen decken sich mit `lib/karate/programm.ts`; die Kennungen der Prüfungs-Kihon-Zeilen verweisen auf die Technik.

## Üben
- **Üben starten**: nimmt die Heute-Auswahl (gleiche Logik wie „Heute üben“: übe ich vor offen, lange nicht dran zuerst, 4 Techniken) oder eine gewählte Gruppe.
- Pro Technik: **Wiederholungen zählen** (großer Knopf, rückgängig), **Seite** rechts/links, **Pausen-Timer** (45 s Standard), **Notiz**.
- Danach „Was saß?“: pro Technik offen · übe ich · sitzt. Das ist dieselbe Stufe wie im Prüfungsprogramm, ein Haken zählt an beiden Stellen.
- **Heute geübt** setzt „zuletzt dran“ (`karate.zuletzt`); Heute zeigt „zuletzt vor 3 Tagen“, lange nicht Geübtes kommt in „Heute üben“ nach vorn.
- **Häufigkeit**: kein Wochenziel (Entscheidung 4.12.), keine Serien, keine Strafen.

## Verbindung zu Training und Coach
- **Keine Doppelung mit Garmin**: Üben ist kein Trainingsumfang. Es wird nicht in Dauer oder Belastung gezählt, und es erzeugt keine Aktivität. Zählt eine geübte Sitzung am selben Tag wie eine Garmin-Karate-Einheit, steht sie als „Techniken geübt“ **an** der Einheit („Was saß heute?“ gibt es schon), nicht daneben.
- Üben ohne Uhr (zu Hause, 10 min) bleibt eine eigene Spur „Grundschule“ im Karate-Verlauf: Tage und Wiederholungen, ohne Belastungswert.
- **Coach** bekommt nur Technikname, Stufe und „zuletzt dran“. Er schlägt vor, was vor der Prüfung noch fehlt. Bei aktiver Verletzung keine Tritte und keine tiefen Stände in der Auswahl (wie heute bei Kumite).

## Die Figuren
Gleicher Look wie die Übungsfiguren aus der Kraft-Bibliothek (`components/training/kraft/UebungsBild.tsx`) und die Silhouette der Körperkarte: Schiefergrau-Verlauf (`--figur-*`), feiner Rand, Haar, zarter blauer Schimmer, die beteiligten Muskeln als helle Flecken in Slate-Blau. Gelenkpunkte je Pose, Seitenansicht (Kiba-dachi von vorn), drei Phasen je Technik.
Das Mockup nutzt schon dieses Rendering. Neu gegenüber den Kraftfiguren: ein zweiter Arm (`e2`, `a2`), weil Karate beide Arme braucht, und Tritte mit dem zweiten Bein (`k2`, `f2`, gibt es schon). Die Posen im Mockup sind Entwürfe; ich würde jede mit dir gegenprüfen, bevor sie in die App kommt. Keine Videos, keine Fremdbilder.

## Technik (Skizze)
- Techniken im Code: `lib/karate/grundschule.ts` (Kennung, Name, Erklärung, Phasen-SVG, Merkpunkte, ab Kyu), `[OF]`.
- Fortschritt: vorhandene `karate_progress` (Stufe) und `settings.karate.zuletzt`. Für Wiederholungen, Notizen und Übungstage braucht es voraussichtlich eine kleine neue Tabelle `karate_uebung` (`user_id`, `item_key`, `day`, `reps`; Notizen in `settings.karate.notizen`) mit RLS. Die Migration schreibt `[DA]` und wartet auf deine Freigabe.
- Keine Erklärtexte in der App über das hinaus, was in den Blättern steht.

## Bauschritte
1. Technikliste und Figuren (nach deiner Durchsicht).
2. Karte, Liste, Technik-Blatt (nur Ansehen und Stufe).
3. Übungsmodus mit Zählen, Timer, Notiz (mit Migration).
4. Coach-Anbindung und Verlauf.
