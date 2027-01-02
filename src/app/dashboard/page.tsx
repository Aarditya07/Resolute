import Link from "next/link";
import FeedbackForm from "@/components/FeedbackForm";
import DashboardOverview from "@/components/DashboardOverview";
import AchievementCards from "@/components/AchievementCards";
import CountUp from "@/components/CountUp";
import GoalCard from "@/components/GoalCard";
import YearGrid from "@/components/YearGrid";
import NudgeInbox from "@/components/NudgeInbox";
import NotificationInbox from "@/components/NotificationInbox";
import { context, myGoals, myCheckins, myJournal, myCircles, allRows } from "@/lib/data";
import { dayIndex, daysInYear, summarize, getAchievements } from "@/lib/progress";

export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const ctx = await context();
  const { today } = ctx;
  const [goals, checkins, journal, circles, nudges, profiles, notifications] = await Promise.all([
    myGoals(ctx),myCheckins(ctx),myJournal(ctx),myCircles(ctx),
    allRows<{id:string;sender_id:string;circle_id:string}>((a,b)=>ctx.supabase.from("nudges").select("id,sender_id,circle_id").eq("recipient_id",ctx.user.id).is("read_at",null).order("created_at",{ascending:false}).order("id").range(a,b)),
    allRows<{id:string;display_name:string}>((a,b)=>ctx.supabase.from("profiles").select("id,display_name").order("id").range(a,b)),
    allRows<{id:string;message:string;goal_id:string|null}>((a,b)=>ctx.supabase.from("notifications").select("id,message,goal_id").eq("user_id",ctx.user.id).is("read_at",null).order("created_at",{ascending:false}).order("id").range(a,b)),
  ]);
  const year = Number(today.slice(0,4));
  const day = dayIndex(today);
  const cards = goals.map(goal => ({goal, progress: summarize(goal, checkins.filter(c => c.goal_id === goal.id), today)}));
  const remaining = cards.filter(c => c.progress.active && !c.progress.checkedThisPeriod && c.progress.done < c.goal.target).length;
  const best = cards.reduce<typeof cards[number] | undefined>((top, card) => !top || card.progress.streak > top.progress.streak ? card : top, undefined);
  const completed = cards.filter(c=>c.progress.done>=c.goal.target).length;
  return (
    <section className="space-y-8 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Your {year}</h1>
          <p className="text-ink/60">Day <CountUp to={day+1} duration={1.2} /> of <CountUp to={daysInYear(year)} duration={1.2} />. You have <CountUp to={remaining} duration={1.2} /> check-ins due.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ctx.isAdmin && <Link href="/admin" className="rounded-full border-2 border-ink/20 px-5 py-2.5 text-sm font-semibold">Admin dashboard</Link>}
          <Link href="/goals/new" className="shrink-0 rounded-full bg-spark px-5 py-2.5 font-semibold text-white">New resolution</Link>
        </div>
      </div>
      <DashboardOverview active={cards.filter(c=>c.progress.active&&c.progress.done<c.goal.target).length} streak={best?.progress.streak??0} streakUnit={best?.goal.frequency==="weekly"?"consecutive weeks":"consecutive days"} completed={completed} remaining={remaining}/>
      <div className="rounded-2xl bg-white p-5 shadow-sm"><YearGrid today={day} year={year} dates={checkins.map(c => c.date)} /></div>
      <FeedbackForm/>
      <NotificationInbox notifications={notifications}/>
      <NudgeInbox nudges={nudges.map(n=>({id:n.id,sender:profiles.find(p=>p.id===n.sender_id)?.display_name??"Member",circleId:n.circle_id,circleName:circles.find(c=>c.id===n.circle_id)?.name??"your circle"}))}/>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map(({goal,progress}) => <GoalCard key={goal.id+today} goal={goal} progress={progress} today={today} journal={journal.filter(j => j.goal_id === goal.id)} timeZone={ctx.hasSettings ? ctx.settings.timezone : undefined} />)}
        {!cards.length && <p className="rounded-2xl bg-white p-5 text-ink/60 shadow-sm">Your resolutions will appear here. <Link href="/goals/new" className="font-semibold text-spark">Create your first one.</Link></p>}
      </div>
      <AchievementCards achievements={getAchievements(goals,checkins,today)}/>
    </section>
  );
}
