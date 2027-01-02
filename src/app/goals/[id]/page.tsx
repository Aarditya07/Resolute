import Link from "next/link";
import { notFound } from "next/navigation";
import CountUp from "@/components/CountUp";
import GoalActivity from "@/components/GoalActivity";
import GoalCard from "@/components/GoalCard";
import YearGrid from "@/components/YearGrid";
import GoalSharing from "@/components/GoalSharing";
import GoalActionPlan from "@/components/GoalActionPlan";
import { context, myCheckins, myJournal, myCircles } from "@/lib/data";
import { summarize, dayIndex, targetLabel, activityHistory, type GoalRow } from "@/lib/progress";
export const dynamic = "force-dynamic";
export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const ctx = await context();
  const {today,supabase,user}=ctx;
  const {data,error}=await supabase.from("goals").select("*").eq("id",id).eq("user_id",user.id).maybeSingle();
  if(error) throw new Error("Could not load resolution");
  if(!data) notFound();
  const goal:GoalRow=data;
  const [checkins,journal,circles,shares,plan] = await Promise.all([myCheckins(ctx,goal.id),myJournal(ctx,goal.id),myCircles(ctx),supabase.from("circle_goals").select("circle_id,visibility").eq("goal_id",goal.id),supabase.from("goal_plans").select("why,first_step,obstacle,backup_plan").eq("goal_id",goal.id).maybeSingle()]);
  if(shares.error || plan.error) throw new Error("Could not load resolution details");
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
      <GoalActivity goal={goal} history={activityHistory(goal,checkins,today)}/>
      <GoalCard goal={goal} today={today} progress={progress} journal={journal} timeZone={ctx.hasSettings ? ctx.settings.timezone : undefined} showAllNotes/>
      <GoalActionPlan goalId={goal.id} initial={plan.data}/>
      <GoalSharing id={goal.id} circles={circles} shares={shares.data ?? []}/>
    </section>
  );
}
