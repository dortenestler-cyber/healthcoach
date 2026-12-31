# Separater Prüfplan für den Bestand

Prüfhypothesen, keine bestätigten Schwachstellen.

1. Vor externer Freigabe bei health-import Herkunftsregeln (CORS *), Authentisierung unabhängig von CORS, Tokenbindung, Replay und Fehlerbody-Logging prüfen. Mit synthetischen Markern sicherstellen, dass auch Proxy und Fehlerberichte keine Payload enthalten.
2. Bestehende Service-Worker-REST-Caches bei Kontowechsel, Offlinebetrieb und Logout auf fremde Treffer und Löschung testen. Neue Pilotabfragen umgehen den Cache. Vorhandene Cache-Einträge separat bewerten.
3. Zugriffspolitiken, Standardrechte, Definer-Funktionen, Exportpfade und Trennung von Watch, Garmin und Coach mit zwei Testkonten prüfen. Keine Weitergabe des bestehenden Coach-Kontexts an die neuen Dienste.
4. Vor Freigabe auf realem iPhone Safari, installierter Web-App und bei Netzwechsel testen. Vollständiges isoliertes Staging mit Widerruf unter Last, Ausfall der Quote, Restore und Löschanfragen abnehmen. Prüfprotokoll ohne Nutzdaten führen.
