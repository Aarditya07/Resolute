"use client";
import { useState } from "react";
import Link from "next/link";
import CountUp from "@/components/CountUp";
import type { Goal } from "@/lib/mock";

export default function GoalCard({ goal }: { goal: Goal }) {
  const [checked, setChecked] = useState(goal.checkedToday);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<string[]>([]);

  const done = goal.done - (goal.checkedToday ? 1 : 0) + (checked ? 1 : 0);
  const pct = Math.round((done / goal.total) * 100);

  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold"><Link href={`/goals/${goal.id}`}>{goal.title}</Link></h3>
          <p className="text-sm text-ink/60">{goal.target} · <CountUp to={goal.streak} duration={1} /> day streak</p>
        </div>
        <button
          onClick={() => setChecked(!checked)}
          aria-pressed={checked}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
            checked ? "bg-done text-white" : "border-2 border-ink/20 hover:border-done"
          }`}
        >
          {checked ? "Done today" : "Check in"}
        </button>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-done transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-ink/60"><CountUp to={done} duration={0.6} /> of <CountUp to={goal.total} duration={1} /> · <CountUp to={pct} duration={0.6} />%</p>

      <button onClick={() => setOpen(!open)} className="mt-3 text-sm font-medium text-spark">
        {open ? "Hide journal" : "Write a progress note"}
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {saved.map((s, i) => <p key={i} className="rounded-lg bg-mist px-3 py-2 text-sm">{s}</p>)}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What did you do today? How did it feel?"
            className="w-full rounded-lg border border-ink/15 p-2 text-sm"
            rows={2}
          />
          <button
            onClick={() => { if (note.trim()) { setSaved([...saved, note.trim()]); setNote(""); } }}
            className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white"
          >
            Save note
          </button>
        </div>
      )}
    </article>
  );
}