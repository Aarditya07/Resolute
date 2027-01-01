import Link from "next/link";
import { notFound } from "next/navigation";
import CountUp from "@/components/CountUp";
import GoalCard from "@/components/GoalCard";
import YearGrid from "@/components/YearGrid";
import GoalSharing from "@/components/GoalSharing";
import { context, myCheckins, myJournal, myCircles } from "@/lib/data";
import { summarize, dayIndex, targetLabel, type GoalRow } from "@/lib/progress";
export const dynamic = "force-dynamic";
export default async function GoalPage({ params }: { params: { id: string } }) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) notFound();
  const ctx = await context();
  const {today,supabase,user}=ctx;
  const {data,error}=await supabase.from("goals").select("*").eq("id",params.id).eq("user_id",user.id).maybeSingle();
  if(error) throw new Error("Could not load resolution");
  if(!data) notFound();
  const goal:GoalRow=data;
  const [checkins,journal,circles,shares] = await Promise.all([myCheckins(ctx,goal.id),myJournal(ctx,goal.id),myCircles(ctx),supabase.from("circle_goals").select("circle_id,visibility").eq("goal_id",goal.id)]);
  if(shares.error) throw new Error("Could not load shares");
  const progress=summarize(goal,checkins,today);
  const stats=[
    {label:"Current streak",value:<><CountUp to={progress.streak} /> {goal.frequency === "weekly" ? "weeks" : "days"}</>},
    {label:"Completed",value:<><CountUp to={progress.done}/> of <CountUp to={goal.target}/></>},
    {label:"Of your target",value:<><CountUp to={progress.pct}/>%</>},
  ];
  return (
    <section className="space-y-6 pt-6">
      <Link href="/dashboard" className="text-sm font-medium text-ink/60">Back to my goals</Link>
      <div className="flex justify-between items-start gap-2"><div><h1 className="font-display text-3xl font-bold">{goal.title}</h1><p className="text-ink/60">{targetLabel(goal)}</p></div><Link href={`/goals/${goal.id}/edit`} className="rounded-full border-2 border-ink/20 px-4 py-2 text-sm font-semibold">Edit</Link></div>
      <div className="grid grid-cols-3 gap-3 text-center">{stats.map(s=><div key={s.label} className="rounded-2xl bg-white p-4 shadow-sm"><p className="font-display text-2xl font-bold">{s.value}</p><p className="text-sm text-ink/60">{s.label}</p></div>)}</div>
      <div className="rounded-2xl bg-white p-5 shadow-sm"><YearGrid year={Number(today.slice(0,4))} today={dayIndex(today)} dates={checkins.map(c=>c.date)}/></div>
      <GoalCard goal={goal} today={today} progress={progress} initialNote={journal.find(j=>j.date===today)?.note ?? ""}/>
      <div><h2 className="font-display text-xl font-semibold">Journal</h2>
        {journal.length ? <ol className="mt-3 space-y-4 border-l-2 border-ink/15 pl-5">{journal.map(j=><li key={j.date}><p className="text-sm text-ink/60">{j.date}</p><p className="whitespace-pre-wrap">{j.note}</p></li>)}</ol> : <p className="mt-2 text-sm text-ink/60">Your progress notes will appear here.</p>}
      </div>
      <GoalSharing id={goal.id} circles={circles} shares={shares.data ?? []}/>
    </section>
  );
}
