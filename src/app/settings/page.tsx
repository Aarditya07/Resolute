"use client";
import { useEffect, useState } from "react";
import { field, labelCls, primaryBtn } from "@/components/ui";

function Toggle({ label, hint, on, set }: { label: string; hint: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-3">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-1.5" />
      <span><span className="block font-medium">{label}</span><span className="text-sm text-ink/60">{hint}</span></span>
    </label>
  );
}

export default function Settings() {
  const [push, setPush] = useState(true);
  const [email, setEmail] = useState(false);
  const [weekly, setWeekly] = useState(true);
  const [saved, setSaved] = useState(false);
  const [tz, setTz] = useState("");
  useEffect(() => setTz(Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); setSaved(true); /* TODO: save to server */ }}
      onChange={() => setSaved(false)}
      className="mx-auto mt-6 max-w-xl space-y-5 rounded-2xl bg-white p-7 shadow-sm"
    >
      <h1 className="font-display text-2xl font-bold">Reminders</h1>
      <Toggle label="Browser notifications" hint="A daily nudge at your reminder time." on={push} set={setPush} />
      <Toggle label="Email reminders" hint="Get the nudge in your inbox as well." on={email} set={setEmail} />
      <Toggle label="Weekly summary" hint="Every Sunday: what you finished and what slipped." on={weekly} set={setWeekly} />

      <div className="grid grid-cols-3 gap-4">
        <div><label htmlFor="t" className={labelCls}>Daily reminder</label><input id="t" type="time" defaultValue="20:00" className={field} /></div>
        <div><label htmlFor="qf" className={labelCls}>Quiet from</label><input id="qf" type="time" defaultValue="22:00" className={field} /></div>
        <div><label htmlFor="qt" className={labelCls}>Quiet until</label><input id="qt" type="time" defaultValue="07:00" className={field} /></div>
      </div>
      <p className="text-sm text-ink/60">Your time zone: {tz || "detecting"}. Streaks reset at midnight in this zone.</p>

      <div className="flex items-center gap-4">
        <button className={primaryBtn}>Save settings</button>
        {saved && <span role="status" className="text-sm font-medium text-done">Saved</span>}
      </div>
    </form>
  );
}
