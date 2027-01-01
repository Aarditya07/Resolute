"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { field, labelCls, primaryBtn } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Circle, GoalRow } from "@/lib/progress";

export default function GoalForm({ today, circles, goal }: { today: string; circles: Circle[]; goal?: GoalRow }) {
  const router = useRouter();
  const [share, setShare] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const read = (key:string) => String(data.get(key) ?? "").trim();
    const payload = {
      title:read("title"),category:read("category"),frequency:read("frequency"),
      target:Number(read("target")),unit:read("unit"),start_date:read("start"),end_date:read("end"),remind_at:read("remind") || null,
    };
    if (!payload.title || !payload.unit || !Number.isInteger(payload.target) || payload.target < 1 || payload.end_date < payload.start_date) return setError("Enter a title, valid target, unit, and date range.");
    setPending(true); setError("");
    try {
      const supabase = createClient();
      if (goal) {
        const {data,error} = await supabase.from("goals").update(payload).eq("id",goal.id).select("id").single();
        if (error || !data) throw error ?? new Error("Goal not found");
      } else {
        const {error} = await supabase.rpc("create_resolution", {
          p_title:payload.title,p_category:payload.category,p_frequency:payload.frequency,p_target:payload.target,p_unit:payload.unit,
          p_start:payload.start_date,p_end:payload.end_date,p_remind:payload.remind_at,p_circle:share ? read("circle") : null,p_visibility:share ? read("visibility") : "progress",
        });
        if (error) throw error;
      }
      router.push(goal ? `/goals/${goal.id}` : "/dashboard"); router.refresh();
    } catch { setError("Could not save the resolution. Check the information and try again."); }
    finally { setPending(false); }
  }
  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-xl space-y-5 rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">{goal ? "Edit resolution" : "New resolution"}</h1>
      <div><label htmlFor="title" className={labelCls}>What do you want to achieve?</label>
        <input id="title" name="title" required maxLength={200} defaultValue={goal?.title} className={field} placeholder="Read 20 books" /></div>
      <div className="grid grid-cols-2 gap-4">
        <div><label htmlFor="cat" className={labelCls}>Category</label><select id="cat" name="category" className={field} defaultValue={goal?.category ?? "Health"}><option>Health</option><option>Learning</option><option>Money</option><option>Habits</option><option>Other</option></select></div>
        <div><label htmlFor="freq" className={labelCls}>Check in</label><select id="freq" name="frequency" className={field} defaultValue={goal?.frequency ?? "daily"}><option value="daily">Every day</option><option value="weekly">Every week</option></select></div>
        <div><label htmlFor="target" className={labelCls}>Target</label><input id="target" name="target" type="number" min={1} max={1000000000} required defaultValue={goal?.target ?? 20} className={field} /></div>
        <div><label htmlFor="unit" className={labelCls}>Unit</label><input id="unit" name="unit" required maxLength={50} defaultValue={goal?.unit ?? "books"} className={field} /></div>
        <div><label htmlFor="start" className={labelCls}>Start date</label><input id="start" name="start" type="date" required defaultValue={goal?.start_date ?? today} className={field} /></div>
        <div><label htmlFor="end" className={labelCls}>End date</label><input id="end" name="end" type="date" required defaultValue={goal?.end_date ?? today.slice(0,4)+"-12-31"} className={field} /></div>
      </div>
      <div><label htmlFor="remind" className={labelCls}>Remind me at</label><input id="remind" name="remind" type="time" defaultValue={goal ? goal.remind_at?.slice(0,5) ?? "" : "20:00"} className={field} /></div>
      {!goal && <div className="rounded-xl bg-mist p-4">
        <label className="flex items-center gap-2 font-medium"><input type="checkbox" disabled={!circles.length} checked={share} onChange={e=>setShare(e.target.checked)} /> Share this with a circle</label>
        {!circles.length && <p className="mt-2 text-sm text-ink/60"><Link href="/circles/new" className="text-spark">Create a circle</Link> or <Link href="/circles/join" className="text-spark">join one</Link> to share progress.</p>}
        {share && <div className="mt-3 space-y-3">
          <select name="circle" aria-label="Circle" className={field} required>{circles.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select name="visibility" aria-label="What friends can see" className={field}><option value="progress">Friends see my progress only</option><option value="full">Friends see my progress and notes</option></select>
        </div>}
      </div>}
      {error && <p role="alert" className="text-sm text-spark">{error}</p>}
      <div className="flex items-center gap-4"><button disabled={pending} className={primaryBtn+" disabled:opacity-50"}>{pending ? "Saving…" : "Save resolution"}</button><Link href={goal ? `/goals/${goal.id}` : "/dashboard"} className="text-sm font-medium">Cancel</Link></div>
    </form>
  );
}
