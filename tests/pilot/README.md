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

Neu abgesichert und getestet: einzelne Mahlzeiten bearbeiten und löschen (Eigentümer-Isolation per RLS, wiederholtes Speichern derselben ID bleibt eine Zeile), sichtbare Quelle (Gramm-Tabelle, Foto, selbst eingetragen) und Bezeichnung, Zielgrenzen (Kalorien 1200–6000, Protein 40–300, Warnung bei Senkung über 20 % oder Protein über 40 % der Kalorien, auch in der Datenbank erzwungen), geplant, absolviert und ausgelassen getrennt (absolviert auch aus Garmin-Aktivitäten), Foto vor dem Senden lokal begrenzt (Typ, 12 MB, 40 Megapixel), Parallel-Wiederholung mit einer Schreibung, Empfangshashes werden nach 30 Tagen gelöscht, Service Worker speichert keine Daten mehr (nur statische Hülle), alte Datenablagen werden beim Aktivieren und Abmelden gelöscht. Gewichtsschreiben ändert nur weight_kg, Taillenwerte bleiben (getestet). Raw-Garmin, Medikamente, Symptome, Verletzungen und Coach-Kontext sind nicht freigebbar (Bereichsliste im SQL fest).

## Staging-Vorbereitung (zweite Runde)

- jpeg.mjs: serverseitiges Prüfen, echtes Decodieren (jpeg-js, Pixel- und Speichergrenze, vorher Kopfprüfung) und Neukodieren aus den Pixeln. Metadaten und Anhänge überleben nicht. Beschädigte, abgeschnittene, doppelte oder mit Anhang versehene Dateien werden abgelehnt. Getestet mit echten, decodierbaren Bildern mit GPS-Marker.
- http-restore.mjs: Gateway hinter echtem HTTP-Server (Sockets, Strom ohne Puffern, hartes Byte- und Zeitlimit im Gateway): Schema, Größe, fehlende Content-Length, Origin, Eingangsquote, Wiederholung nach verlorener Antwort. Sicherung und Wiederherstellung per PGlite-Datenverzeichnis: Summen gleich, pilot_private.after_restore() verwirft alle Tokens, bekannte Vorgänge werden nicht doppelt gebucht, RLS bleibt.
- Service Worker: Keine persistente Ablage von Datenabfragen, weder im Klartext noch verschlüsselt (ungeprüfte Token-Claims ließen sich sonst nicht sicher binden). Nur die statische Hülle bleibt offline. Test mit gültigem, abgelaufenem, manipuliertem und fehlendem Token.
- Das Gateway selbst authentifiziert über Token-Hash und Konto-Bindung in der Datenbank, nicht über Supabase-JWT. Die Anbindung an ein Staging-Supabase (lokaler Stack) und eine echte Prüfung von Rollen, PostgREST und Verbindungspools steht aus.

## Noch zu tun vor Live (Freigabebedarf)

1. Lokaler Supabase-Stack in CI (Docker) mit den vollständigen Migrationen plus beiden Vorlagen-SQL, Wiederholung der Tests über echte Verbindungen. Kostenfrei, braucht nur Dodos Ja zum CI-Job.
2. Eigene Datenbankrolle und Verbindung für pilot_gateway, Quote vor Tokenprüfung, Zusage zu Hosting und Region des Gateways. Betrifft ein Hosting-Projekt, daher Dodos Zustimmung.
3. meal-photo als Supabase-Function mit eigener JWT-Prüfung, atomarer Quote, cleanJPEG (jpeg.mjs) und Anbieter-Vertrag zur Aufbewahrung. Brauchen: Secret (Dodo), Freigabe.
4. Sicherung und Wiederherstellung auf dem gehosteten Projekt einmal proben (Dodo).
5. Unabhängige Sicherheitsprüfung vor Live.

## Warum das Gateway mit Token-Hash statt Supabase-JWT arbeitet

Carlo ist kein Supabase-Konto und soll keine Sitzung der Nutzerin erhalten. Ein JWT der Nutzerin wäre ein Vollzugriff auf alle ihre Tabellen. Stattdessen erteilt die Nutzerin mit ihrem echten JWT (RPC pilot_access, nur für Rolle authenticated, Konto aus auth.uid()) einen eigenen, begrenzten Zugang: nur der SHA-256-Hash des Geheimnisses liegt in der Datenbank, mit festen Bereichen, 24 Stunden Laufzeit, Mengengrenze und Widerruf. Das Gateway verbindet sich als eigene Rolle pilot_gateway, die nur pilot_command ausführen darf. Die JWT-Bindung wird deshalb dort geprüft, wo ein Konto freigibt oder widerruft (stack.mjs: echte Tokens, abgelaufen, falsche Signatur, manipuliert, fremdes Konto).

## Entfallene Offline-Funktion

Der Service Worker hielt bisher Supabase-Lesezugriffe (Tabellen) für den Offline-Betrieb vor. Das entfällt: Ohne Netz zeigt die App ihre Hülle, aber keine zuletzt geladenen Werte mehr (z. B. Garmin-Verläufe, Tagebuch, Gesundheit).

## Dritte Runde: Schalter, Foto-Handler, Zugang, Parallelität

- **Staging-Schalter:** Foto-Analyse, Foto-Zustimmung und Carlo-Zugang erscheinen nur, wenn NEXT_PUBLIC_PILOT_STAGING genau dem Host der Supabase-Adresse entspricht (lib/pilot.ts, getestet in flag.mjs). Ohne Wert, also in Produktion und im normalen Build von ci.yml, ist alles aus. Der Design-Test und test:design setzen 127.0.0.1.
- **Lokaler Test ist gesperrt:** stack.mjs bricht ab, wenn API_URL oder DB_URL nicht auf localhost zeigen oder PILOT_LOCAL_ONLY=1 fehlt. Admin-SQL geht nur an diese lokale Datenbank.
- **Foto-Handler (meal-photo.mjs, edge/meal-photo.ts):** Herkunft fest, Konto über Supabase Auth (/auth/v1/user), serverseitige Foto-Zustimmung und atomare Tagesquote (20) per RPC pilot_photo_charge, Eingangsgrenze und begrenzter Strom, Decodieren und Neukodieren, Antwort nur kcal, protein und unsicher. Kein Konto- oder Gesundheitskontext geht an den Anbieter (getestet). Der Handler läuft im Test in Node gegen den lokalen Stack mit nachgebildetem Anbieter. Zusätzlich läuft er in der lokalen Edge Runtime des Stacks (Deno, supabase functions serve): ci.yml kopiert ihn nur zur Laufzeit nach supabase/functions/meal-photo, im Repo liegt er bewusst unter tests/pilot, damit ein Merge ihn nicht hochlädt. Anbieter und Schlüssel sind nachgebildet (synthetisch).
- **Zugang für Carlo:** Das Geheimnis liegt nur im Arbeitsspeicher, nie im DOM, wird einmal per Knopf in die Zwischenablage kopiert und nach 60 Sekunden oder beim Schließen verworfen. Aktive Bereiche und Ablauf kommen nach dem Neuladen vom Server (pilot_status, ohne Prüfwert). Senderbindung gibt es nicht auf Netzebene: Der Schutz besteht aus dem Token-Hash, der eigenen Datenbankrolle pilot_gateway (nur sie, nicht anon oder authenticated, darf pilot_command ausführen, im Stack geprüft; service_role ist Administrator), 30 Anfragen je Minute je Zugang (im Stack mit der echten Rolle geprüft, 31. Anfrage abgelehnt) und der Quote vor dem Gateway, die noch zu bauen ist. Eine Bindung an den Absender im Netz (feste Adresse oder mTLS) gehört in den Eingangsproxy und ist nicht gebaut.
- **Training:** Geplant, absolviert und ausgelassen getrennt, Garmin und erledigte Pläne derselben Sportart zählen einmal. Garmin-Abfrage ohne Alias, Tagesende exklusiv 00:00 des Folgetags. Die Seite fragt mit den Feldlisten aus selects.json. Dieselben Abfragen laufen im Stack-Test gegen echtes PostgREST, die Browser-Tests prüfen, dass die Seite dieselben Felder sendet.
- **Gewicht:** Carlo überschreibt nie einen vorhandenen Wert desselben Tages (abgelehnt), Taille bleibt unberührt.
- **Mahlzeit nach Neuladen:** Unbestätigte Mahlzeit samt ID liegt bis zur Bestätigung im sessionStorage des Tabs und wird mit gleicher ID erneut gesendet.
- **Parallelität:** Acht unabhängige Datenbankverbindungen: gleiche ID gleichzeitig ergibt eine Buchung, Widerruf gegen gleichzeitiges Schreiben ohne Phantomzeilen, nach Widerruf geht nichts mehr durch.

## Grenzen, ehrlich

- **Verschlüsselung:** Keine eigene Verschlüsselung der Daten in der Anwendung. Es gilt die Verschlüsselung im Ruhezustand und bei der Übertragung des Hosters. Eine Verschlüsselung einzelner Felder ist nicht gebaut.
- **Restore:** Geprobt mit PGlite und im lokalen Stack: pg_dump der laufenden Datenbank, pg_restore in eine frische Datenbank, Summen, Empfangshashes, RLS und Richtlinien gleich, after_restore() verwirft alle Freigaben, alte Tokens werden mit der echten Gateway-Rolle abgelehnt. pg_restore meldet erwartete Fehler bei Supabase-eigenen Objekten (Eigentümer supabase_admin). Offen: Point-in-Time-Recovery, getrennte Schlüssel und eine Probe auf dem gehosteten Projekt.
- **Aufbewahrung:** Empfangshashes 30 Tage, Foto-Quote 7 Tage, Bilder werden nicht gespeichert. Löschfristen für Mahlzeiten legt Dodo fest.
- **Offline:** Nur die statische Hülle. Vor einem Merge entscheidet Dodo, ob ein sicheres Offline-Modell nötig ist.
- Satz weiter oben, die Fotovorlage brauche noch Decoder und Quote, ist durch diese Runde überholt: Decoder, Quote und Zustimmung sind im Test umgesetzt, Betrieb mit Secrets und Anbieter-Vertrag nicht.

- **Aktualisierung vierte Runde:** Foto-Handler in lokaler Edge Runtime, Rate-Limit mit echter Rolle und Restore-Probe im Stack sind umgesetzt (siehe oben). Weiter offen: Verschlüsselung auf Feldebene, Point-in-Time-Recovery, Quote und Absenderbindung am Eingangsproxy, iPhone-Test, Anbieter-Vertrag und echte Secrets.
