import { Group } from "@/components/SettingsView";

const SCHRITTE = [
  { titel: "Schlüssel erzeugen", text: "In Garmin Connect im Browser anmelden und die Seite connect.garmin.com/app/settings/personalApiToken öffnen. Create Key wählen, Bedingungen annehmen, Laufzeit 1 Jahr wählen." },
  { titel: "Schlüssel kopieren", text: "Sofort kopieren. Garmin zeigt ihn nur einmal." },
  { titel: "Secret ersetzen", text: "In Supabase unter Edge Functions › Secrets den Wert von GARMIN_API_KEY durch den neuen Schlüssel ersetzen." },
  { titel: "Ablaufdatum eintragen (optional)", text: "Nur für die Warnung vor Ablauf. Falls es das Secret GARMIN_API_KEY_EXPIRES noch nicht gibt, im selben Fenster neu anlegen: Name GARMIN_API_KEY_EXPIRES, Wert das Ablaufdatum als JJJJ-MM-TT. Die App warnt dann 14 Tage vorher. Ohne das Secret funktioniert alles andere weiter." },
  { titel: "Prüfen", text: "In der App auf Heute nach unten ziehen. Im Status auf der Garmin-Seite sollte der Schlüssel „Gültig“ zeigen." },
];

const MELDUNGEN = [
  { label: "Schlüssel abgelehnt (500, 401, 403)", note: "Der Schlüssel ist abgelaufen oder falsch kopiert. Neuen Schlüssel erzeugen und ersetzen." },
  { label: "GARMIN_API_KEY fehlt in den Supabase-Secrets", note: "Das Secret gibt es nicht oder es heißt anders. Mit genau diesem Namen anlegen." },
  { label: "Abgelaufen oder „in x Tagen“", note: "Die Laufzeit endet bald oder ist vorbei. Schlüssel erneuern und das Ablaufdatum anpassen." },
  { label: "Ablauf unbekannt", note: "GARMIN_API_KEY_EXPIRES fehlt. Das Datum als Secret eintragen." },
  { label: "Funktion garmin-sync antwortet nicht", note: "Die Funktion ist nicht hochgeladen. Den letzten Merge unter GitHub › Actions prüfen." },
  { label: "Keine neuen Werte, keine Meldung", note: "Garmin hat noch nicht synchronisiert. Uhr mit Garmin Connect abgleichen, dann auf Heute nach unten ziehen." },
];

// Hilfe bei Fehlern: auf der Garmin-Seite eingeklappt
export default function AnleitungenView() {
  return (
    <details className="settings-fold">
      <summary className="settings-row">
        <span className="row-label">Hilfe bei Fehlern</span>
        <span className="settings-chevron" aria-hidden="true">⌄</span>
      </summary>
      <Group title="Garmin-Schlüssel erneuern">
        {SCHRITTE.map((s, i) => (
          <div key={s.titel} className="settings-row">
            <span className="stack">
              <span className="row-label">{i + 1}. {s.titel}</span>
              <span className="meta">{s.text}</span>
            </span>
          </div>
        ))}
      </Group>
      <Group title="Typische Meldungen">
        {MELDUNGEN.map((m) => (
          <div key={m.label} className="settings-row">
            <span className="stack">
              <span className="row-label">{m.label}</span>
              <span className="meta">{m.note}</span>
            </span>
          </div>
        ))}
      </Group>
    </details>
  );
}
