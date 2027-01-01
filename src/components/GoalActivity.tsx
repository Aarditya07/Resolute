"use client";
import ActivityRibbon from "@/components/react-bits/ActivityRibbon";
import type { GoalRow } from "@/lib/progress";
export default function GoalActivity({goal, history}: {goal:GoalRow;history:{date:string;value:number}[]}) {
  const format = new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  const data=history.map(p=>({label:format.format(new Date(p.date+"T00:00:00Z")),value:p.value}));
  return <section className="rounded-2xl bg-white p-4 sm:p-5 shadow-sm" aria-label="Goal activity">
    <h2 className="font-display text-xl font-semibold">Your activity</h2>
    <p className="mt-1 text-sm text-ink/60">Daily progress for the last {history.length || 30} {history.length===1?"day":"days"} of this resolution.</p>
    {data.length ? <ActivityRibbon key={history[history.length-1].date} data={data} label="Daily progress" unit={goal.unit} color="#0E9F8E" height={135} width={1200} rounded={false} showDelta={false} className="mt-3 !rounded-xl !shadow-none !px-2 sm:!px-5 !bg-mist/50"/> : <p className="mt-4 text-sm text-ink/60">Activity will appear when this resolution begins.</p>}
  </section>;
}
