# Garmin-Schlüssel erneuern

Der Garmin-Schlüssel (`GARMIN_API_KEY`) läuft nach der gewählten Laufzeit ab. Danach holt die App keine Garmin-Daten mehr. Auf Heute erscheint ein Fehlerbanner.

## Schritte
1. In Garmin Connect im Browser anmelden und https://connect.garmin.com/app/settings/personalApiToken öffnen.
2. **Create Key** wählen, Bedingungen annehmen, Laufzeit **1 Jahr** wählen.
3. Schlüssel sofort kopieren. Garmin zeigt ihn nur einmal.
4. In Supabase unter **Edge Functions → Secrets** das Secret `GARMIN_API_KEY` durch den neuen Schlüssel ersetzen.
5. Dasselbe Secret-Fenster: `GARMIN_API_KEY_EXPIRES` auf das neue Ablaufdatum setzen (Format JJJJ-MM-TT). Damit warnt die App 14 Tage vorher.
6. In der App auf Heute nach unten ziehen. Unter Einstellungen › Einrichtungs-Check prüfen, dass der Schlüssel „Gültig“ ist.

## Typische Meldungen
| Meldung | Bedeutung | Was tun |
|---|---|---|
| „Garmin-Schlüssel abgelehnt (500)“ oder (401/403) | Schlüssel abgelaufen oder falsch kopiert | Neuen Schlüssel erzeugen, Schritte 1–6 |
| „GARMIN_API_KEY fehlt in den Supabase-Secrets“ | Das Secret gibt es nicht oder heißt anders | Secret `GARMIN_API_KEY` anlegen |
| Einrichtungs-Check: „Abgelaufen“ oder „in x Tagen“ | Laufzeit endet bald oder ist vorbei | Schlüssel erneuern, `GARMIN_API_KEY_EXPIRES` aktualisieren |
| Einrichtungs-Check: „Ablauf unbekannt“ | `GARMIN_API_KEY_EXPIRES` fehlt | Datum als Secret eintragen |
| „Funktion garmin-sync“ nicht erreichbar | Edge Function nicht hochgeladen | Letzten Merge in GitHub Actions prüfen |
| Keine neuen Werte, keine Meldung | Garmin hat noch nicht synchronisiert | Uhr mit Garmin Connect abgleichen, dann auf Heute nach unten ziehen |

Garmin schickt etwa eine Woche vor Ablauf eine Erinnerung per E-Mail.
