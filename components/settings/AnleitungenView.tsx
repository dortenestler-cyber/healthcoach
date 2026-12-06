import { Group } from "@/components/SettingsView";

const SCHRITTE = [
  { titel: "Schlüssel erzeugen", text: "In Garmin Connect im Browser anmelden und die Seite connect.garmin.com/app/settings/personalApiToken öffnen. Create Key wählen, Bedingungen annehmen, Laufzeit 1 Jahr wählen." },
  { titel: "Schlüssel kopieren", text: "Sofort kopieren. Garmin zeigt ihn nur einmal." },
  { titel: "Secret ersetzen", text: "In Supabase unter Edge Functions › Secrets den Wert von GARMIN_API_KEY durch den neuen Schlüssel ersetzen." },
  { titel: "Ablaufdatum eintragen (optional)", text: "Nur für die Warnung vor Ablauf. Falls es das Secret GARMIN_API_KEY_EXPIRES noch nicht gibt, im selben Fenster neu anlegen: Name GARMIN_API_KEY_EXPIRES, Wert das Ablaufdatum als JJJJ-MM-TT. Die App warnt dann 14 Tage vorher. Ohne das Secret funktioniert alles andere weiter." },
  { titel: "Prüfen", text: "In der App auf Heute nach unten ziehen. Im Status auf der Garmin-Seite sollte der Schlüssel „Gültig“ zeigen." },
];

// Ersatz, solange der Garmin-Abruf nicht läuft: Garmin Connect → Apple Health → Kurzbefehl → Health Coach
const KURZBEFEHL = [
  { titel: "Garmin Connect mit Apple Health verbinden", text: "iPhone: Einstellungen › Health › Datenfreigabe › Apps › Garmin Connect, alle Kategorien einschalten (Schlaf, Schritte, Herzfrequenz, Trainings). Garmin Connect nach dem Abgleich der Uhr einmal öffnen. Stress, Body Battery und HRV gibt Garmin nicht an Apple Health weiter." },
  { titel: "Schlüssel erzeugen", text: "Oben unter Apple Health „Neuen Kurzbefehl-Schlüssel erzeugen“, Schlüssel und Adresse kopieren und in Notizen ablegen. Der Schlüssel wird nur einmal gezeigt. „Verbindung testen“ muss „Verbindung klappt“ zeigen." },
  { titel: "Schritte und Ruhepuls", text: "App Kurzbefehle › +. Aktion „Gesundheitsproben suchen“: Typ Schritte, Startdatum ist heute, Quelle Garmin Connect (sonst zählen iPhone und Uhr doppelt). Dann „Statistik berechnen“ (Summe) und „Variable festlegen“ schritte. Ebenso Typ Ruheherzfrequenz (letzte 2 Tage, neueste zuerst, Limit 1) als ruhepuls." },
  { titel: "Schlaf", text: "Gesundheitsproben suchen: Typ Schlaf, letzte 36 Stunden, Quelle Garmin Connect. „Für jedes Objekt wiederholen“: zweimal „Datum formatieren“ (Start- und Enddatum, Format ISO 8601), dann „Wörterbuch“ mit start, end und stage (Wert der Probe), und „Zur Variablen hinzufügen“ schlaf." },
  { titel: "Trainings", text: "Gesundheitsproben suchen (oder Trainings suchen): Typ Trainings, letzte 2 Tage. Wiederholen wie bei Schlaf, Wörterbuch mit type (Trainingstyp), start, end (ISO 8601) und distance_km (Zahl, in Kilometern), zur Variablen trainings. Puls fehlt meist, das ist ok." },
  { titel: "Senden", text: "Aktion „Wörterbuch“ mit steps, resting_hr (Zahlen), sleep (Variable schlaf) und workouts (Variable trainings). Dann „Inhalt von URL abrufen“: Adresse einfügen, Methode POST, Kopfzeilen Authorization = Bearer und der Schlüssel (mit Leerzeichen dazwischen) und Content-Type = application/json, Anfragetext Datei = das Wörterbuch. Kommt „Keine gültige JSON“, Anfragetext auf JSON stellen und die Einträge dort anlegen." },
  { titel: "Von Hand testen", text: "Kurzbefehl mit ▶ starten, Zugriffe auf Health und Adresse mit „Immer erlauben“ bestätigen. Mit „Ergebnis anzeigen“ muss ok: true erscheinen. 401 heißt Schlüssel falsch oder getrennt, 500 mit apple_at heißt Migration fehlt. Danach in der App auf Heute nach unten ziehen." },
  { titel: "Täglich ausführen", text: "Kurzbefehle › Automation › + › Persönliche Automation › Tageszeit 8:00, Täglich, „Kurzbefehl ausführen“, „Vor Ausführung fragen“ aus. Dasselbe für 21:30. Mit Health-Zugriff läuft es nur bei entsperrtem iPhone, der Lauf am Abend ist der sichere." },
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
      <Group title="Apple Health per Kurzbefehl">
        {KURZBEFEHL.map((s, i) => (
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
