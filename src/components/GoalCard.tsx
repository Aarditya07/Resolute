"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CountUp from "@/components/CountUp";
import ClickSpark, { type ClickSparkHandle } from "@/components/react-bits/ClickSpark";
import AnimatedList from "@/components/react-bits/AnimatedList";
import JournalTimestamp from "@/components/JournalTimestamp";
import { type GoalRow, type JournalEntry, type summarize, mergeJournalEntries, targetLabel } from "@/lib/progress";
import { createClient } from "@/lib/supabase/client";

export default function GoalCard({ goal, progress, today, journal, timeZone, showAllNotes=false }: {
  goal: GoalRow; progress: ReturnType<typeof summarize>; today: string; journal: JournalEntry[]; timeZone?:string; showAllNotes?:boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [confirmedNotes, setConfirmedNotes] = useState<JournalEntry[]>([]);
  const [saved, setSaved] = useState(false);
  const [value, setValue] = useState(String(progress.todayValue || 1));
  const [todayValue, setTodayValue] = useState(progress.todayValue);
  const [pending, setPending] = useState(false);
  const pendingRef=useRef(false);
  const sparkRef=useRef<ClickSparkHandle>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setTodayValue(progress.todayValue);
    setValue(String(progress.todayValue || 1));
  }, [progress.todayValue]);
  // The database response is immediately visible, and server refreshes are merged by record ID.
  const notes=mergeJournalEntries(confirmedNotes,journal);
  const shownNotes=showAllNotes?notes:notes.slice(0,3);
  const done = progress.done - progress.todayValue + todayValue;
  const pct = Math.min(100, Math.round(done / goal.target * 100));
  async function checkin(next: number) {
    if (pendingRef.current) return;
    if (!Number.isInteger(next) || next < 0 || next > 1000000000) return setError("Enter a whole number between 1 and 1,000,000,000.");
    pendingRef.current=true;setPending(true);setError("");
    try {
      const {error} = await createClient().rpc("set_checkin", { p_goal: goal.id, p_date: today, p_value: next });
      if (error) throw error;
      setTodayValue(next);
      if (next > 0) sparkRef.current?.spark();
      router.refresh();
    } catch { setError("Could not save your check-in. Please try again."); }
    finally { pendingRef.current=false;setPending(false); }
  }
  async function saveNote() {
    if (pendingRef.current) return;
    const text=note.trim();
    if (!text) return setError("Write a note first.");
    pendingRef.current=true;setPending(true);setError("");setSaved(false);
    try {
      const {data,error}=await createClient().from("journal_entries").insert({goal_id:goal.id,date:today,note:text}).select("id,goal_id,user_id,date,note,created_at").single();
      if (error || !data) throw error ?? new Error("Note could not be loaded");
      setConfirmedNotes(previous=>mergeJournalEntries(previous,[data as JournalEntry]));
      setNote("");setSaved(true);
      router.refresh();
    } catch { setError("Could not save your note. Please try again."); }
    finally { pendingRef.current=false;setPending(false); }
  }
  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold"><Link href={`/goals/${goal.id}`}>{goal.title}</Link></h3>
          <p className="text-sm text-ink/60">{targetLabel(goal)} · <CountUp to={progress.streak} duration={1} /> {goal.frequency === "weekly" ? "week" : "day"} streak</p>
        </div>
        <ClickSpark ref={sparkRef} manual sparkColor={["#F5B83D","#E8467C","#0E9F8E"]} sparkCount={14} sparkRadius={54} sparkSize={10} shape="star" duration={650} className="!h-auto !w-auto shrink-0"><button disabled={pending || !progress.active} onClick={() => checkin(todayValue ? 0 : 1)} aria-pressed={todayValue > 0}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${todayValue ? "bg-done text-white" : "border-2 border-ink/20 hover:border-done"}`}>
          {todayValue ? "Done today" : progress.active ? "Check in" : "Outside goal dates"}
        </button></ClickSpark>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-done transition-all" style={{width:`${pct}%`}} />
      </div>
      <p className="mt-1 text-xs text-ink/60"><CountUp to={done} duration={0.6} /> of <CountUp to={goal.target} duration={1} /> · <CountUp to={pct} duration={0.6} />%</p>
      {progress.active && <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-3 text-sm font-medium text-spark">{open ? "Hide journal editor" : "Write a progress note"}</button>}
      {open && progress.active && (
        <div className="mt-2 space-y-2">
          <form className="flex items-center gap-2" onSubmit={e=>{e.preventDefault();checkin(Number(value));}}>
            <label className="text-sm" htmlFor={`value-${goal.id}`}>Today&apos;s {goal.unit}</label>
            <input id={`value-${goal.id}`} type="number" min="1" max="1000000000" required className="w-20 rounded-lg border border-ink/15 p-2 text-sm" value={value} onChange={e=>setValue(e.target.value)} />
            <button disabled={pending} className="rounded-full bg-ink px-3 py-1.5 text-sm text-white disabled:opacity-50">Save</button>
          </form>
          <form onSubmit={e=>{e.preventDefault();saveNote();}} className="space-y-2">
            <label className="sr-only" htmlFor={`note-${goal.id}`}>Progress note</label>
            <textarea id={`note-${goal.id}`} value={note} onChange={e=>{setNote(e.target.value);setSaved(false);}} disabled={pending} maxLength={5000} required placeholder="What did you do today? How did it feel?" className="w-full rounded-lg border border-ink/15 p-2 text-sm" rows={3} />
            <div className="flex items-center gap-3"><button disabled={pending || !note.trim()} className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Saving…" : "Save note"}</button>{saved&&<span role="status" className="text-sm font-medium text-done">Note saved</span>}</div>
          </form>
        </div>
      )}
      {(notes.length>0||showAllNotes)&&<section id={showAllNotes?"journal":undefined} className="mt-4 space-y-2">
        <div className="flex justify-between gap-2"><h4 className="text-sm font-semibold">Journal <span className="font-normal text-ink/50">({notes.length})</span></h4>
          {!showAllNotes&&<Link href={`/goals/${goal.id}#journal`} className="text-xs font-medium text-spark">View all</Link>}</div>
        {shownNotes.length===0&&<p className="text-sm text-ink/60">Your progress notes will appear here.</p>}
        {shownNotes.length>0&&<AnimatedList items={shownNotes.map(entry=>({id:entry.id,title:<div className="w-full min-w-0"><JournalTimestamp createdAt={entry.created_at} timeZone={timeZone}/><p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">{entry.note}</p></div>}))} interactive={false} ariaLabel="Journal entries" frame={false} theme="light" width="100%" maxHeight={showAllNotes?520:320} showGradients={false} animateOnce animation="slide" selectOnHover={false} enableArrowNavigation={false} itemClassName="!p-3" renderItem={item=>typeof item==="string"?item:item.title}/> }
      </section>}
      {error && <p role="alert" className="mt-2 text-sm text-spark">{error}</p>}
    </article>
  );
}
