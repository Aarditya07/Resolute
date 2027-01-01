"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CountUp from "@/components/CountUp";
import { type GoalRow, type summarize, targetLabel } from "@/lib/progress";
import { createClient } from "@/lib/supabase/client";

export default function GoalCard({ goal, progress, today, initialNote }: {
  goal: GoalRow; progress: ReturnType<typeof summarize>; today: string; initialNote: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(initialNote);
  const [savedNote, setSavedNote] = useState(initialNote);
  const [value, setValue] = useState(String(progress.todayValue || 1));
  const [todayValue, setTodayValue] = useState(progress.todayValue);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setTodayValue(progress.todayValue);
    setValue(String(progress.todayValue || 1));
  }, [progress.todayValue]);
  const done = progress.done - progress.todayValue + todayValue;
  const pct = Math.min(100, Math.round(done / goal.target * 100));
  async function checkin(next: number) {
    if (!Number.isInteger(next) || next < 0 || next > 1000000000) return setError("Enter a whole number between 1 and 1,000,000,000.");
    setPending(true); setError("");
    try {
      const {error} = await createClient().rpc("set_checkin", { p_goal: goal.id, p_date: today, p_value: next });
      if (error) throw error;
      setTodayValue(next);
      router.refresh();
    } catch { setError("Could not save your check-in. Please try again."); }
    finally { setPending(false); }
  }
  async function saveNote() {
    if (!note.trim()) return setError("Write a note first.");
    setPending(true); setError("");
    try {
      const {error} = await createClient().rpc("save_journal", {p_goal:goal.id,p_date:today,p_note:note.trim()});
      if (error) throw error;
      setSavedNote(note.trim());
      router.refresh();
    } catch { setError("Could not save your note. Please try again."); }
    finally { setPending(false); }
  }
  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold"><Link href={`/goals/${goal.id}`}>{goal.title}</Link></h3>
          <p className="text-sm text-ink/60">{targetLabel(goal)} · <CountUp to={progress.streak} duration={1} /> {goal.frequency === "weekly" ? "week" : "day"} streak</p>
        </div>
        <button disabled={pending || !progress.active} onClick={() => checkin(todayValue ? 0 : 1)} aria-pressed={todayValue > 0}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${todayValue ? "bg-done text-white" : "border-2 border-ink/20 hover:border-done"}`}>
          {todayValue ? "Done today" : progress.active ? "Check in" : "Outside goal dates"}
        </button>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-done transition-all" style={{width:`${pct}%`}} />
      </div>
      <p className="mt-1 text-xs text-ink/60"><CountUp to={done} duration={0.6} /> of <CountUp to={goal.target} duration={1} /> · <CountUp to={pct} duration={0.6} />%</p>
      <button onClick={() => setOpen(!open)} className="mt-3 text-sm font-medium text-spark">{open ? "Hide journal" : "Write a progress note"}</button>
      {open && (
        <div className="mt-2 space-y-2">
          {progress.active && <form className="flex items-center gap-2" onSubmit={e=>{e.preventDefault();checkin(Number(value));}}>
            <label className="text-sm" htmlFor={`value-${goal.id}`}>Today&apos;s {goal.unit}</label>
            <input id={`value-${goal.id}`} type="number" min="1" max="1000000000" required className="w-20 rounded-lg border border-ink/15 p-2 text-sm" value={value} onChange={e=>setValue(e.target.value)} />
            <button disabled={pending} className="rounded-full bg-ink px-3 py-1.5 text-sm text-white disabled:opacity-50">Save</button>
          </form>}
          {savedNote && <p className="rounded-lg bg-mist px-3 py-2 text-sm">{savedNote}</p>}
          {progress.active && <>
            <textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={5000} placeholder="What did you do today? How did it feel?" className="w-full rounded-lg border border-ink/15 p-2 text-sm" rows={2} />
            <button disabled={pending} onClick={saveNote} className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Save note</button>
          </>}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-spark">{error}</p>}
    </article>
  );
}
