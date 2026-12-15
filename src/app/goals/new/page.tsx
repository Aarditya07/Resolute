"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { field, labelCls, primaryBtn } from "@/components/ui";

export default function NewGoal() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [share, setShare] = useState(false);
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Name your resolution, for example: Read 20 books.");
    router.push("/dashboard"); // TODO: save with a server action
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-xl space-y-5 rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">New resolution</h1>

      <div>
        <label htmlFor="title" className={labelCls}>What do you want to achieve?</label>
        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className={field} placeholder="Read 20 books" />
        {error && <p role="alert" className="mt-1 text-sm text-spark">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="cat" className={labelCls}>Category</label>
          <select id="cat" className={field}>
            <option>Health</option><option>Learning</option><option>Money</option><option>Habits</option><option>Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="freq" className={labelCls}>Check in</label>
          <select id="freq" className={field}><option>Every day</option><option>Every week</option></select>
        </div>
        <div>
          <label htmlFor="target" className={labelCls}>Target</label>
          <input id="target" type="number" min={1} defaultValue={20} className={field} />
        </div>
        <div>
          <label htmlFor="unit" className={labelCls}>Unit</label>
          <input id="unit" defaultValue="books" className={field} />
        </div>
        <div>
          <label htmlFor="start" className={labelCls}>Start date</label>
          <input id="start" type="date" defaultValue="2027-01-01" className={field} />
        </div>
        <div>
          <label htmlFor="end" className={labelCls}>End date</label>
          <input id="end" type="date" defaultValue="2027-12-31" className={field} />
        </div>
      </div>

      <div>
        <label htmlFor="remind" className={labelCls}>Remind me at</label>
        <input id="remind" type="time" defaultValue="20:00" className={field} />
      </div>

      <div className="rounded-xl bg-mist p-4">
        <label className="flex items-center gap-2 font-medium">
          <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
          Share this with a circle
        </label>
        {share && (
          <div className="mt-3 space-y-3">
            <select aria-label="Circle" className={field}><option>Hostel gang</option></select>
            <select aria-label="What friends can see" className={field}>
              <option>Friends see my progress only</option>
              <option>Friends see my progress and notes</option>
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4">
        <button className={primaryBtn}>Save resolution</button>
        <Link href="/dashboard" className="text-sm font-medium">Cancel</Link>
      </div>
    </form>
  );
}
