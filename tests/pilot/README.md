# Isolierter Coach-Pilot

Nur synthetische Tests. Kein Deployment, keine automatische Verbindung. Die beiden SQL-Dateien sind Testvorlagen außerhalb des Migrationspfads. Die App erwartet die Tabellen auf einer isolierten Instanz. Ohne sie bleibt Speichern gesperrt.

## Lokal prüfen

- npm ci, dann npm run typecheck und npm run test:design mit Playwright Chromium. Die Design-Suite baut mit der lokalen REST-Attrappe. Die neuen Tests liegen in tests/design/essen.spec.ts.
- Für den isolierten PostgreSQL-Test zusätzlich npm install --no-save --package-lock=false @electric-sql/pglite@0.6.4 und npm run test:pilot (check.mjs und sw.mjs, läuft auch in der Pflicht-Prüfung ci.yml). Der Test erzeugt flüchtige Nutzer, Rollen und vereinfachte Bestandstabellen im Arbeitsspeicher. Er lädt beide SQL-Dateien und prüft RLS, Rollen, Kontoisolation, Injection, fehlende Authentisierung, Scope, Replay, Konflikt, Rotation, Ablauf, Widerruf, Limit, Feldschutz und die Foto-Grenze. Er ersetzt keinen Abgleich mit vollständigen Supabase-Migrationen, PostgREST und parallelen Transaktionen.

## Vertrauensgrenzen

- Die App speichert ausschließlich Tag und Nährwerte je Mahlzeit mit einem zufälligen Schlüssel pro Konto. Text bleibt im Formular. Diktat erfolgt über die Gerätetastatur gemäß deren Datenschutzeinstellungen. Die kleine lokale Gramm-Tabelle ist eine grobe Orientierung. Unbekannte oder gemischte Angaben werden vollständig zur manuellen Eingabe zurückgegeben. Keine Audioaufnahme. Offline bleibt der Entwurf nur im laufenden Tab. Wiederholen nutzt denselben Schlüssel. Nach einem Neuladen zuerst den Tagesstand prüfen.
- Foto nur nach Einzelbestätigung. Canvas exportiert verkleinertes JPEG ohne Originalmetadaten. Sichtbare private Informationen können enthalten bleiben. Keine fremden Personen, Dokumente oder anderen Daten fotografieren. Die separate Vorlage meal-photo.mjs benötigt vor Einsatz eine fest konfigurierte Origin, serverseitige JWT-Prüfung mit atomarer Quote, Größenlimit vor dem Parsen, einen JPEG-Decoder mit Pixelgrenze und erneuter Kodierung, ein zugelassenes Modell und einen separaten Serverschlüssel. Keine Speicherung durch den Anbieter zulassen, Aufbewahrung vertraglich prüfen. Nur die beiden Zahlen und ein Unsicherheitsflag kommen zurück. Kein Zugriff auf weitere Tabellen oder Tools.
- Carlo erhält ausschließlich bewusst gewählte Rechte. App erzeugt 256 Zufallsbits und zeigt das Geheimnis einmal an. Nur der Hash geht zur Besitzer-RPC. Sicherer Transfer in einen separaten Secret Store ist noch einzurichten. Kein Chat, URL-Parameter, Browser-Speicher oder Analytics. Ein gestohlener Bearer erlaubt bis zum Widerruf oder Ablauf neue Befehle. Vor Livebetrieb sendergebundene Identität, erneute Anmeldung vor Freigabe und sichere Bestätigung einzelner Schreibvorgänge prüfen.
- gateway.mjs erfordert serverseitiges POST ohne Origin, JSON bis 1024 Bytes und Bearer hc1_ gefolgt von 64 kleinen Hexzeichen. Eingangsproxy muss Body-Größe, TLS, IP-Quote und Zeitlimit erzwingen. allow muss eine verteilte Quote vor Tokenprüfung umsetzen. Eigene DB-Verbindung mit ausschließlich pilot_gateway, keine Service Role. Vorab PUBLIC-Rechte aller vorhandenen Funktionen und Schemas sowie Rechte des Definers auditieren und auf benötigte Spalten reduzieren. Hash wie Geheimnis behandeln. Keine Header, SQL-Parameter, Nutzdaten oder Fehlerdetails protokollieren.
- JSON enthält id (neue UUID je Vorgang), day (ISO-Ortstag), op (food, training oder weight mit .read oder .write). Lesen liefert Tagesgesamtwerte, geplante Sportarten mit Status oder maximal 14 Gewichtstage. Schreiben benötigt zusätzlich kcal und protein, sport oder kg. Training legt einen Plan an. Gewicht ersetzt nur weight_kg. Kein Freitext, keine Nutzerwahl. RPC sperrt die Freigabe, prüft Ablauf und zählt maximal 30 Versuche je Minute. Empfang und Schreiben sind atomar. Identische Wiederholung liefert received ohne Nutzdaten, geänderte Wiederholung denied. Für erneutes Lesen neue UUID verwenden. Empfangshashes sind pseudonym und müssen geschützt bleiben. Aufbewahrung mindestens bis außerhalb des erlaubten Datumsfensters und aller Restore-Fenster.
- Wochencheck ist eine momentane Selbsteinschätzung ohne Historie. Kein medizinisches Modell, keine automatische Zielsenkung. Tagesziele sind manuell, bisher nur technisch auf gültige Zahlen begrenzt. Fachliche Prüfung von Portionswerten, Zielschutz, Empfehlungen und Zugänglichkeit erforderlich.

## Wiederherstellung und Freigabe

Verschlüsselte konsistente Sicherung von Nahrung, Zielen, Bestandstabellen und Empfangsstatus mit getrennt verwalteten Schlüsseln, minimalem Zugriff, Löschfristen und Point-in-Time-Recovery vorsehen. Restore isoliert ohne Netz und ohne aktive Freigaben durchführen. Alle Tokens verwerfen, ausstehende Vorgänge vor erneutem Versand abgleichen, Fremdschlüssel, Summen, RLS und Replay testen. Erst nach dokumentierter Wiederherstellungsprobe, bestätigten Wiederanlaufzielen und unabhängiger Sicherheitsprüfung neu autorisieren. Bei Vorfällen Gateway und Fotozugriff sperren, Freigaben widerrufen, Daten erhalten und Auswirkung prüfen. Keine automatische Rückmigration.

## Stand der Nachprüfung (Übergabe Carlo)

Neu abgesichert und getestet: einzelne Mahlzeiten bearbeiten und löschen (Eigentümer-Isolation per RLS, wiederholtes Speichern derselben ID bleibt eine Zeile), sichtbare Quelle (Gramm-Tabelle, Foto, selbst eingetragen) und Bezeichnung, Zielgrenzen (Kalorien 1200–6000, Protein 40–300, Warnung bei Senkung über 20 % oder Protein über 40 % der Kalorien, auch in der Datenbank erzwungen), geplant, absolviert und ausgelassen getrennt (absolviert auch aus Garmin-Aktivitäten), Foto vor dem Senden lokal begrenzt (Typ, 12 MB, 40 Megapixel), Parallel-Wiederholung mit einer Schreibung, Empfangshashes werden nach 30 Tagen gelöscht, Service Worker speichert Kontodaten nur je Konto (Token-Subjekt), verwirft sie bei Kontowechsel und Abmelden und speichert ohne Anmeldung oder für Essens-Tabellen nichts.

Nicht live geprüft: echte Supabase-Instanz, PostgREST, parallele Transaktionen über getrennte Verbindungen, echtes iPhone Safari, Edge Function meal-photo (nur Vorlage), Quote vor dem Gateway, sendergebundene Token, Sicherung und Wiederherstellung. Gewichtsschreiben ändert nur weight_kg, Taillenwerte bleiben (getestet). Raw-Garmin, Medikamente, Symptome, Verletzungen und Coach-Kontext sind nicht freigebbar (Bereichsliste im SQL fest).

## Staging-Vorbereitung (zweite Runde)

- jpeg.mjs: serverseitiger JPEG-Bereiniger als Eingabe für meal-photo (cleanJPEG). Prüft Aufbau, Dateigröße und Pixelgrenze, verwirft EXIF, XMP, ICC, Kommentare und alle APP-Segmente, lässt nur Bildsegmente durch. Getestet mit synthetischem Bild mit GPS-Marker.
- http-restore.mjs: Gateway hinter echtem HTTP-Server (Sockets): Schema, Größe, fehlende Content-Length, Origin, Eingangsquote, Wiederholung nach verlorener Antwort. Sicherung und Wiederherstellung per PGlite-Datenverzeichnis: Summen gleich, pilot_private.after_restore() verwirft alle Tokens, bekannte Vorgänge werden nicht doppelt gebucht, RLS bleibt.
- Service Worker: Offline-Lesen nur mit passendem Konto und Sitzung, gültiger Ablaufzeit, Stand unter 24 Stunden. Abgelehnte Token (401/403) leeren den Speicher. Die Signatur kann der Service Worker nicht prüfen. Ein Angreifer mit Zugriff auf das entsperrte Gerät liegt außerhalb dieses Schutzes.
- Das Gateway selbst authentifiziert über Token-Hash und Konto-Bindung in der Datenbank, nicht über Supabase-JWT. Die Anbindung an ein Staging-Supabase (lokaler Stack) und eine echte Prüfung von Rollen, PostgREST und Verbindungspools steht aus.

## Noch zu tun vor Live (Freigabebedarf)

1. Lokaler Supabase-Stack in CI (Docker) mit den vollständigen Migrationen plus beiden Vorlagen-SQL, Wiederholung der Tests über echte Verbindungen. Kostenfrei, braucht nur Dodos Ja zum CI-Job.
2. Eigene Datenbankrolle und Verbindung für pilot_gateway, Quote vor Tokenprüfung, Zusage zu Hosting und Region des Gateways. Betrifft ein Hosting-Projekt, daher Dodos Zustimmung.
3. meal-photo als Supabase-Function mit eigener JWT-Prüfung, atomarer Quote, cleanJPEG (jpeg.mjs) und Anbieter-Vertrag zur Aufbewahrung. Brauchen: Secret (Dodo), Freigabe.
4. Sicherung und Wiederherstellung auf dem gehosteten Projekt einmal proben (Dodo).
5. Unabhängige Sicherheitsprüfung vor Live.
