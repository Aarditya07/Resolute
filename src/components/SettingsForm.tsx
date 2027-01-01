"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BellToggle from "@/components/react-bits/BellToggle";
import { field, labelCls, primaryBtn } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Settings } from "@/lib/progress";
function Toggle({label,hint,on,set,disabled}:{label:string;hint:string;on:boolean;set:(v:boolean)=>void;disabled:boolean}) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-3"><div className="min-w-0 flex-1 basis-48"><span className="block font-medium">{label}</span><span className="text-sm text-ink/60">{hint}</span></div><BellToggle label={label} pressed={on} onChange={set} disabled={disabled} offLabel="Off" onLabel="On" background="#EEF2F7" color="#12233F" onBackground="#0E9F8E" onColor="#FFFFFF" badge={false} size="sm" /></div>;
}
export default function SettingsForm({initial,hasSettings,name,userId}:{initial:Settings;hasSettings:boolean;name:string;userId:string}) {
  const router=useRouter();
  const [inApp,setInApp]=useState(initial.in_app);
  const [push,setPush]=useState(initial.push);
  const [email,setEmail]=useState(initial.email);
  const [weekly,setWeekly]=useState(initial.weekly);
  const [tz,setTz]=useState(initial.timezone);
  const [saved,setSaved]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{if(!hasSettings)setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);},[hasSettings]);
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    const displayName=String(data.get("displayName")??"").trim();
    if(!displayName)return setError("Enter a display name.");
    setPending(true);setSaved(false);setError("");
    try {
      const supabase=createClient();
      const r=await supabase.rpc("save_reminder_settings",{p_remind:data.get("remind"),p_quiet_from:data.get("quietFrom"),p_quiet_to:data.get("quietTo"),p_timezone:tz,p_push:push,p_email:email,p_weekly:weekly,p_in_app:inApp});
      if(r.error)throw r.error;
      const profile=await supabase.from("profiles").update({display_name:displayName}).eq("id",userId).select("id").single();
      if(profile.error)throw profile.error;
      setSaved(true);router.refresh();
    } catch {setError("Could not save all settings. Please try again.");}
    finally {setPending(false);}
  }
  return <form onSubmit={submit} onChange={()=>setSaved(false)} className="mx-auto mt-6 max-w-xl space-y-5 rounded-2xl bg-white p-7 shadow-sm">
    <h1 className="font-display text-2xl font-bold">Settings</h1>
    <div><label htmlFor="displayName" className={labelCls}>Display name</label><input id="displayName" name="displayName" defaultValue={name} required maxLength={100} className={field}/><p className="text-sm text-ink/60">Visible to people in your circles.</p></div>
    <h2 className="font-display text-xl font-bold">Reminders</h2>
    <p className="text-sm text-ink/60">In-app reminders are scheduled automatically. Browser and email delivery will be enabled in a later update.</p>
    <Toggle disabled={pending} label="In-app reminders" hint="Receive reminders and weekly summaries on your dashboard." on={inApp} set={v=>{setInApp(v);setSaved(false);}}/>
    <Toggle disabled={pending} label="Browser notifications" hint="A daily nudge at your reminder time." on={push} set={v=>{setPush(v);setSaved(false);}}/>
    <Toggle disabled={pending} label="Email reminders" hint="Get the nudge in your inbox as well." on={email} set={v=>{setEmail(v);setSaved(false);}}/>
    <Toggle disabled={pending} label="Weekly summary" hint="Every Sunday: what you finished and what slipped." on={weekly} set={v=>{setWeekly(v);setSaved(false);}}/>
    <div className="grid grid-cols-3 gap-4">
      <div><label htmlFor="t" className={labelCls}>Daily reminder</label><input id="t" name="remind" type="time" required defaultValue={initial.remind_at.slice(0,5)} className={field}/></div>
      <div><label htmlFor="qf" className={labelCls}>Quiet from</label><input id="qf" name="quietFrom" type="time" required defaultValue={initial.quiet_from.slice(0,5)} className={field}/></div>
      <div><label htmlFor="qt" className={labelCls}>Quiet until</label><input id="qt" name="quietTo" type="time" required defaultValue={initial.quiet_to.slice(0,5)} className={field}/></div>
    </div>
    <div><label className={labelCls} htmlFor="timezone">Time zone</label><input id="timezone" required className={field} value={tz} onChange={e=>setTz(e.target.value)}/><button type="button" onClick={()=>{setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);setSaved(false);}} className="mt-2 text-sm font-medium text-spark">Use device time zone</button><p className="text-sm text-ink/60">Check-in dates use this time zone. Save your settings to apply it.</p></div>
    <div className="flex items-center gap-4"><button disabled={pending} className={primaryBtn+" disabled:opacity-50"}>{pending?"Saving…":"Save settings"}</button>{saved&&<span role="status" className="text-sm font-medium text-done">Saved</span>}</div>
    {error&&<p role="alert" className="text-sm text-spark">{error}</p>}
  </form>;
}
