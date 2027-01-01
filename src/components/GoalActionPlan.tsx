"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import type {GoalPlan} from "@/lib/progress";
import {field,labelCls,primaryBtn} from "@/components/ui";

const prompts: {key:keyof GoalPlan;label:string;placeholder:string}[]=[
  {key:"why",label:"Why does this matter to you?",placeholder:"What will change if you achieve this?"},
  {key:"first_step",label:"What is your next small step?",placeholder:"Read for ten minutes after dinner."},
  {key:"obstacle",label:"What might get in the way?",placeholder:"I might be too busy or tired."},
  {key:"backup_plan",label:"If that happens, what will you do instead?",placeholder:"Read one page before bed and return to my routine tomorrow."},
];
const empty:GoalPlan={why:"",first_step:"",obstacle:"",backup_plan:""};

export default function GoalActionPlan({goalId,initial}:{goalId:string;initial:GoalPlan|null}) {
  const router=useRouter();
  const [plan,setPlan]=useState<GoalPlan>(initial??empty);
  const [open,setOpen]=useState(!!initial);
  const [pending,setPending]=useState(false);
  const [saved,setSaved]=useState(false);
  const [error,setError]=useState("");
  async function save(e:React.FormEvent) {
    e.preventDefault();if(pending)return;
    setPending(true);setSaved(false);setError("");
    try {
      const {error}=await createClient().rpc("save_goal_plan",{p_goal:goalId,p_why:plan.why.trim(),p_first_step:plan.first_step.trim(),p_obstacle:plan.obstacle.trim(),p_backup_plan:plan.backup_plan.trim()});
      if(error)throw error;
      setSaved(true);router.refresh();
    } catch {setError("Could not save your action plan. Please try again.");}
    finally {setPending(false);}
  }
  return <section className="rounded-2xl bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-display text-xl font-semibold">Action plan</h2><p className="mt-1 text-sm text-ink/60">Make a practical plan for days when motivation runs low.</p></div>
      <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="rounded-full border-2 border-ink/20 px-4 py-2 text-sm font-semibold">{open?"Hide plan":initial?"View plan":"Make a plan"}</button>
    </div>
    {open&&<form onSubmit={save} className="mt-4 space-y-4">
      <p className="text-xs text-ink/60">This plan stays private, even if you share your goal.</p>
      {prompts.map(p=><label key={p.key} className={labelCls+" block"}>{p.label}<textarea value={plan[p.key]} onChange={e=>{setPlan({...plan,[p.key]:e.target.value});setSaved(false);}} disabled={pending} maxLength={1000} rows={2} placeholder={p.placeholder} className={field+" font-normal text-sm"}/></label>)}
      <div className="flex items-center gap-3"><button disabled={pending} className={primaryBtn+" disabled:opacity-50"}>{pending?"Saving…":"Save action plan"}</button>{saved&&<span role="status" className="text-sm font-medium text-done">Plan saved</span>}</div>
      {error&&<p role="alert" className="text-sm text-spark">{error}</p>}
    </form>}
  </section>;
}
