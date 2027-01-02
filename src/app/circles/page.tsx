import Link from "next/link";
import CountUp from "@/components/CountUp";
import NudgeButton from "@/components/NudgeButton";
import JoinChallengeButton from "@/components/JoinChallengeButton";
import CheckinDiscussion from "@/components/CheckinDiscussion";
import LeaveCircle from "@/components/LeaveCircle";
import JournalTimestamp from "@/components/JournalTimestamp";
import { allRows, context, myCircles } from "@/lib/data";
import { type GoalRow, type Checkin, type JournalEntry, summarize } from "@/lib/progress";
export const dynamic="force-dynamic";
type Member={user_id:string;role:string};
type Profile={id:string;display_name:string};
type Share={goal_id:string;visibility:string;challenge_id:string};
type Reaction={checkin_id:string;user_id:string;emoji:string};
type Comment={id:string;checkin_id:string;user_id:string;body:string};
export default async function Circles({searchParams}:{searchParams:Promise<{circle?:string | string[]}>}) {
  const ctx=await context();
  const {supabase,user,today}=ctx;
  const circles=await myCircles(ctx);
  const { circle: requestedCircle } = await searchParams;
  const circle=circles.find(c=>c.id===requestedCircle)??circles[0];
  const actions=<div className="flex flex-wrap gap-2 text-sm font-semibold">
    <Link href="/circles/join" className="rounded-full border-2 border-ink/20 px-4 py-2">Join a circle</Link>
    <Link href="/circles/new" className="rounded-full bg-ink px-4 py-2 text-white">Create a circle</Link>
  </div>;
  if(!circle) return <section className="pt-6 space-y-5"><h1 className="font-display text-3xl font-bold">Your circles</h1>{actions}<p className="rounded-2xl bg-white p-5 text-ink/60 shadow-sm">Create a circle or join using an invite code to track progress together.</p></section>;
  // RLS limits all reads to the caller's own and explicitly shared data.
  const [members,profiles,shares,allGoals,allCheckins,allNotes,reactions,comments]=await Promise.all([
    allRows<Member>((a,b)=>supabase.from("circle_members").select("user_id,role").eq("circle_id",circle.id).order("user_id").range(a,b)),
    allRows<Profile>((a,b)=>supabase.from("profiles").select("id,display_name").order("id").range(a,b)),
    allRows<Share>((a,b)=>supabase.from("circle_goals").select("goal_id,visibility,challenge_id").eq("circle_id",circle.id).order("goal_id").range(a,b)),
    allRows<GoalRow>((a,b)=>supabase.from("goals").select("*").order("id").range(a,b)),
    allRows<Checkin>((a,b)=>supabase.from("checkins").select("*").order("date",{ascending:false}).order("id").range(a,b)),
    allRows<JournalEntry>((a,b)=>supabase.from("journal_entries").select("*").order("created_at",{ascending:false}).order("id",{ascending:false}).range(a,b)),
    allRows<Reaction>((a,b)=>supabase.from("reactions").select("checkin_id,user_id,emoji").eq("circle_id",circle.id).order("checkin_id").order("user_id").order("emoji").range(a,b)),
    allRows<Comment>((a,b)=>supabase.from("comments").select("id,checkin_id,user_id,body").eq("circle_id",circle.id).order("created_at").order("id").range(a,b)),
  ]);
  const name=(uid:string)=>uid===user.id?"You":profiles.find(p=>p.id===uid)?.display_name??"Member";
  const visibility=new Map(shares.map(s=>[s.goal_id,s.visibility]));
  const goals=allGoals.filter(g=>visibility.has(g.id));
  const checkins=allCheckins.filter(c=>visibility.has(c.goal_id));
  const notes=allNotes.filter(n=>visibility.get(n.goal_id)==="full");
  const shared=goals.map(g=>({g,progress:summarize(g,checkins.filter(c=>c.goal_id===g.id),today)}));
  const groups=new Map<string,typeof shared>();
  for(const row of shared){const challenge=shares.find(s=>s.goal_id===row.g.id)?.challenge_id??row.g.id;groups.set(challenge,[...(groups.get(challenge)??[]),row]);}
  const board=members.map(m=>({id:m.user_id, count:checkins.filter(c=>c.user_id===m.user_id).length})).sort((a,b)=>b.count-a.count);
  return (
    <section className="pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl font-bold">{circle.name}</h1><p className="text-ink/60">{members.map(m=>name(m.user_id)).join(", ")}</p></div>{actions}
      </div>
      {circles.length>1 && <div className="mt-4 flex flex-wrap gap-2">{circles.map(c=><Link key={c.id} href={`/circles?circle=${c.id}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${c.id===circle.id?"bg-ink text-white":"bg-white"}`}>{c.name}</Link>)}</div>}
      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Shared resolutions</h2>
        <p className="text-sm text-ink/60">Follow your friends&apos; progress and keep each other accountable.</p>
        {!shared.length && <p className="mt-4 text-sm">No shared resolutions yet. <Link href="/goals/new" className="font-semibold text-spark">Share one.</Link></p>}
        <div className="mt-4 space-y-5">{Array.from(groups.entries()).map(([challenge,items])=>{
          const template=items.find(x=>x.g.id===challenge)??items[0];
          const joined=items.some(x=>x.g.user_id===user.id);
          return <div key={challenge} className="rounded-xl border border-ink/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display font-semibold">{template.g.title}</h3>{!joined&&today<=template.g.end_date&&<JoinChallengeButton circle={circle.id} goal={template.g.id}/>}</div>
            <ul className="mt-3 space-y-3">{items.map(({g,progress})=><li key={g.id}>
              <div className="flex items-center justify-between text-sm"><span className="font-medium">{name(g.user_id)}{g.title!==template.g.title?` · ${g.title}`:""}</span><span><CountUp to={progress.done} duration={1.2}/> of <CountUp to={g.target} duration={1.2}/></span></div>
              <div className="mt-1 h-2 rounded-full bg-ink/10"><div className="h-full rounded-full bg-done" style={{width:`${progress.pct}%`}}/></div>
            </li>)}</ul>
          </div>;
        })}</div>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-[2fr_1fr]">
        <div className="space-y-3"><h2 className="font-display text-xl font-semibold">Latest check-ins</h2>
          {!checkins.length&&<p className="rounded-2xl bg-white p-4 text-sm text-ink/60 shadow-sm">Check-ins from shared resolutions will appear here.</p>}
          {checkins.slice(0,30).map(c=>{
            const g=goals.find(g=>g.id===c.goal_id);
            if(!g)return null;
            const dailyNotes=notes.filter(n=>n.goal_id===c.goal_id&&n.date===c.date);
            const cheers=reactions.filter(r=>r.checkin_id===c.id&&r.emoji==="👏");
            return <article key={c.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-sm"><b>{name(c.user_id)}</b> checked in on {g.title} <span className="text-ink/50">· {c.date}</span></p>
              <p className="mt-1">{c.value} {g.unit}</p>
              {dailyNotes.map(note=><div key={note.id} className="mt-2 rounded-lg bg-mist p-2"><JournalTimestamp createdAt={note.created_at} timeZone={ctx.hasSettings ? ctx.settings.timezone : undefined}/><p className="mt-1 whitespace-pre-wrap break-words">{note.note}</p></div>)}
              <CheckinDiscussion circle={circle.id} checkin={c.id} cheers={cheers.length} cheered={cheers.some(r=>r.user_id===user.id)} comments={comments.filter(x=>x.checkin_id===c.id).map(x=>({id:x.id,name:name(x.user_id),body:x.body,canReport:x.user_id!==user.id}))}/>
            </article>;
          })}
        </div>
        <aside className="space-y-6">
          <div className="rounded-2xl bg-white p-4 shadow-sm"><h2 className="font-display text-lg font-semibold">Check-ins</h2><ol className="mt-2 space-y-1 text-sm">{board.map(b=><li key={b.id} className="flex justify-between"><span>{name(b.id)}</span><span className="flex items-center gap-2"><b><CountUp to={b.count} duration={1.2}/></b>{b.id!==user.id&&<NudgeButton name={name(b.id)} circle={circle.id} recipient={b.id}/>}</span></li>)}</ol></div>
          <div className="rounded-2xl bg-ink p-4 text-white"><h2 className="font-display text-lg font-semibold">Invite a friend</h2><p className="mt-1 text-sm text-white/70">Share this code to add them to the circle.</p><p className="mt-2 break-all rounded-lg bg-white/10 px-3 py-2 text-center text-sm font-semibold tracking-wide">{circle.invite_code}</p></div>
          <LeaveCircle id={circle.id} user={user.id} owner={circle.owner_id===user.id}/>
        </aside>
      </div>
    </section>
  );
}
