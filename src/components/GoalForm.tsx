"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { field, labelCls, primaryBtn } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import Stepper, { Step } from "@/components/react-bits/Stepper";
import type { Circle, GoalRow } from "@/lib/progress";

export default function GoalForm({ today, circles, goal }: { today: string; circles: Circle[]; goal?: GoalRow }) {
  const router=useRouter();
  const [values,setValues]=useState(()=>({
    title:goal?.title??"",category:goal?.category??"Health",frequency:goal?.frequency??"daily",
    target:String(goal?.target??20),unit:goal?.unit??"books",start:goal?.start_date??today,
    end:goal?.end_date??today.slice(0,4)+"-12-31",remind:goal?goal.remind_at?.slice(0,5)??"":"20:00",
    circle:circles[0]?.id??"",visibility:"progress",
  }));
  const [share,setShare]=useState(false);
  const [step,setStep]=useState(1);
  const [pending,setPending]=useState(false);
  const lock=useRef(false);
  const [error,setError]=useState("");
  function update(key:keyof typeof values,value:string) {setValues(v=>({...v,[key]:value}));setError("");}
  function validate(stage:number) {
    if (stage===1 && (!values.title.trim()||values.title.trim().length>200)) return "Enter a resolution title (up to 200 characters).";
    if (stage===2 && (!Number.isInteger(Number(values.target))||Number(values.target)<1||Number(values.target)>1000000000||!values.unit.trim()||values.unit.trim().length>50||!values.start||!values.end||values.end<values.start)) return "Enter a whole-number target, unit and valid date range.";
    if (stage===3 && share && !circles.some(c=>c.id===values.circle)) return "Choose a circle to share with.";
    return "";
  }
  function go(next:number) {
    if(lock.current)return;
    const message=next>step?validate(step):"";
    if(message){setError(message);return;}
    setError("");setStep(next);
  }
  async function save() {
    if(lock.current)return;
    for(let stage=1;stage<=3;stage++){const message=validate(stage);if(message){setError(message);if(!goal)setStep(stage);return;}}
    const payload={title:values.title.trim(),category:values.category,frequency:values.frequency,target:Number(values.target),unit:values.unit.trim(),start_date:values.start,end_date:values.end,remind_at:values.remind||null};
    lock.current=true;setPending(true);setError("");
    try {
      const supabase=createClient();
      if(goal){
        const {data,error}=await supabase.from("goals").update(payload).eq("id",goal.id).select("id").single();
        if(error||!data)throw error??new Error("Goal not found");
      }else{
        const {error}=await supabase.rpc("create_resolution",{p_title:payload.title,p_category:payload.category,p_frequency:payload.frequency,p_target:payload.target,p_unit:payload.unit,p_start:payload.start_date,p_end:payload.end_date,p_remind:payload.remind_at,p_circle:share?values.circle:null,p_visibility:share?values.visibility:"progress"});
        if(error)throw error;
      }
      router.push(goal?`/goals/${goal.id}`:"/dashboard");router.refresh();
    }catch{setError("Could not save the resolution. Check the information and try again.");lock.current=false;setPending(false);}
  }
  const basics=<div className="space-y-4">
    <div><label htmlFor="title" className={labelCls}>What do you want to achieve?</label><input id="title" name="title" required maxLength={200} value={values.title} onChange={e=>update("title",e.target.value)} className={field} placeholder="Read 20 books"/></div>
    <div><label htmlFor="cat" className={labelCls}>Category</label><select id="cat" name="category" className={field} value={values.category} onChange={e=>update("category",e.target.value)}><option>Health</option><option>Learning</option><option>Money</option><option>Habits</option><option>Other</option></select></div>
  </div>;
  const target=<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <div className="sm:col-span-2"><label htmlFor="freq" className={labelCls}>Check in</label><select id="freq" name="frequency" className={field} value={values.frequency} onChange={e=>update("frequency",e.target.value)}><option value="daily">Every day</option><option value="weekly">Every week</option></select></div>
    <div><label htmlFor="target" className={labelCls}>Target</label><input id="target" name="target" type="number" min={1} max={1000000000} required value={values.target} onChange={e=>update("target",e.target.value)} className={field}/></div>
    <div><label htmlFor="unit" className={labelCls}>Unit</label><input id="unit" name="unit" required maxLength={50} value={values.unit} onChange={e=>update("unit",e.target.value)} className={field}/></div>
    <div><label htmlFor="start" className={labelCls}>Start date</label><input id="start" name="start" type="date" required value={values.start} onChange={e=>update("start",e.target.value)} className={field}/></div>
    <div><label htmlFor="end" className={labelCls}>End date</label><input id="end" name="end" type="date" min={values.start} required value={values.end} onChange={e=>update("end",e.target.value)} className={field}/></div>
  </div>;
  const reminders=<div className="space-y-4">
    <div><label htmlFor="remind" className={labelCls}>Remind me at</label><input id="remind" name="remind" type="time" value={values.remind} onChange={e=>update("remind",e.target.value)} className={field}/><p className="mt-1 text-xs text-ink/60">Optional daily reminder time.</p></div>
    {!goal&&<div className="rounded-xl bg-mist p-4">
      <label className="flex items-center gap-2 font-medium"><input type="checkbox" disabled={!circles.length} checked={share} onChange={e=>{setShare(e.target.checked);setError("");}}/> Share this with a circle</label>
      {!circles.length&&<p className="mt-2 text-sm text-ink/60"><Link href="/circles/new" className="text-spark">Create a circle</Link> or <Link href="/circles/join" className="text-spark">join one</Link> to share progress.</p>}
      {share&&<div className="mt-3 space-y-3"><select name="circle" aria-label="Circle" className={field} required value={values.circle} onChange={e=>update("circle",e.target.value)}>{circles.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select name="visibility" aria-label="What friends can see" className={field} value={values.visibility} onChange={e=>update("visibility",e.target.value)}><option value="progress">Friends see my progress only</option><option value="full">Friends see my progress and notes</option></select></div>}
    </div>}
  </div>;
  const review=<div className="space-y-3"><h2 className="font-display text-xl font-bold break-words">{values.title}</h2><dl className="grid grid-cols-2 gap-3 rounded-xl bg-mist p-4 text-sm">
    {[["Category",values.category],["Check-ins",values.frequency],["Target",values.target+" "+values.unit],["Dates",values.start+" – "+values.end],["Reminder",values.remind||"None"],["Sharing",share?(circles.find(c=>c.id===values.circle)?.name??"Circle")+(values.visibility==="full"?" · progress & notes":" · progress only"):"Private"]].map(([label,value])=><div key={label} className="min-w-0"><dt className="text-xs text-ink/60">{label}</dt><dd className="break-words font-semibold">{value}</dd></div>)}
  </dl></div>;
  return <form noValidate={!goal} onSubmit={e=>{e.preventDefault();if(goal||step===4)void save();else go(step+1);}} className="mx-auto mt-6 max-w-xl space-y-5 rounded-2xl bg-white p-4 shadow-sm sm:p-7">
    <h1 className="font-display text-2xl font-bold">{goal?"Edit resolution":"New resolution"}</h1>
    {goal?<>{basics}{target}{reminders}</>:<Stepper step={step} onStepChange={go} onFinalStepCompleted={()=>void save()} theme="light" accentColor="#E8467C" radius={18} width="100%" frame={false} linear disableStepIndicators showFooter backButtonProps={{disabled:pending}} nextButtonProps={{disabled:pending}} completeButtonText={pending?"Saving…":"Save resolution"}>
      <Step title="Goal">{basics}</Step>
      <Step title="Target">{target}</Step>
      <Step title="Reminders">{reminders}</Step>
      <Step title="Review">{review}</Step>
    </Stepper>}
    {error&&<p role="alert" className="text-sm text-spark">{error}</p>}
    <div className="flex items-center gap-4">{goal&&<button disabled={pending} className={primaryBtn+" disabled:opacity-50"}>{pending?"Saving…":"Save resolution"}</button>}<Link href={goal?`/goals/${goal.id}`:"/dashboard"} className="text-sm font-medium text-ink/70">Cancel</Link></div>
  </form>;
}
