"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { CHECKIN_LEVELS, CHECKIN_QUESTIONS } from "@/lib/catalog";
import SegmentWahl from "@/components/ui/SegmentWahl";
import { ErfassenGruppe, ErfassenZeile } from "@/components/ui/Erfassen";
import EditSheet from "@/components/ui/EditSheet";
import { useBlatt } from "@/lib/useBlatt";
import YesterdaySymptoms from "@/components/tagebuch/YesterdaySymptoms";

type Checkin = { energy: number | null; sleep: number | null; mood: number | null };
const empty: Checkin = { energy: null, sleep: null, mood: null };

// Check-in eines Tages (Paket B): eine Zeile unter „Morgens“, Tipp öffnet das Blatt mit drei Segment-Fragen.
// Jede Antwort speichert sofort, auch unvollständig. Heute zusätzlich die Frage, ob die Symptome von gestern noch da sind.
export default function CheckinCard({ day, isToday, onSymptoms, ohneGruppe }: { day: string; isToday: boolean; onSymptoms?: () => void; ohneGruppe?: boolean }) {
  const [checkin, setCheckin] = useState<Checkin>(empty);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  useBlatt("checkin", () => setOpen(true));

  const load = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const { data, error: e } = await sb.from("checkins").select("energy, sleep, mood").eq("day", day).maybeSingle();
    if (e) {
      setError("Check-in konnte nicht geladen werden: " + e.message);
      return;
    }
    setCheckin(data ? { energy: data.energy, sleep: data.sleep, mood: data.mood } : empty);
  }, [day]);

  useEffect(() => {
    load();
  }, [load]);

  const set = async (key: keyof Checkin, v: number) => {
    const next = { ...checkin, [key]: v };
    setCheckin(next);
    const sb = supabase();
    if (!sb) return;
    const { error: e } = await sb.from("checkins").upsert({ day, ...next, source: "app" }, { onConflict: "user_id,day" });
    setError(e ? "Check-in konnte nicht gespeichert werden: " + e.message : "");
  };

  const answered = CHECKIN_QUESTIONS.filter((q) => checkin[q.key] !== null);
  const complete = answered.length === CHECKIN_QUESTIONS.length;
  const summary = answered.length
    ? answered.map((q) => `${q.label} ${CHECKIN_LEVELS[(checkin[q.key] ?? 1) - 1]}`).join(" · ")
    : isToday ? "Wie geht es dir heute?" : "Noch offen";

  return (
    <>
      {ohneGruppe ? (
        <ErfassenZeile icon="sun" ton="erholung" titel="Check-in" text={summary} rechts={complete ? "erledigt" : answered.length ? "weiter" : "leer"} onClick={() => setOpen(true)} />
      ) : (
        <ErfassenGruppe titel="Morgens">
          <ErfassenZeile icon="sun" ton="erholung" titel="Check-in" text={summary} rechts={complete ? "erledigt" : answered.length ? "weiter" : "leer"} onClick={() => setOpen(true)} />
        </ErfassenGruppe>
      )}
      {isToday && !ohneGruppe && <YesterdaySymptoms day={day} onChanged={onSymptoms} />}
      <EditSheet title={isToday ? "Morgen-Check-in" : "Check-in"} open={open} onClose={() => setOpen(false)} instant error={error}>
        {CHECKIN_QUESTIONS.map((q) => (
          <SegmentWahl key={q.key} label={q.label} levels={CHECKIN_LEVELS} value={checkin[q.key]} onChange={(v) => set(q.key, v)} />
        ))}
      </EditSheet>
    </>
  );
}
