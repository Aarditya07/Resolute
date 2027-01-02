"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import AnimatedList from "@/components/react-bits/AnimatedList";
import {createClient} from "@/lib/supabase/client";
export default function NotificationInbox({notifications}:{notifications:{id:string;message:string;goal_id:string|null}[]}) {
  const router=useRouter();
  const [pending,setPending]=useState<string|null>(null);
  const [error,setError]=useState("");
  async function dismiss(id:string){
    setPending(id);setError("");
    try {
      const {error}=await createClient().from("notifications").update({read_at:new Date().toISOString()}).eq("id",id);
      if(error)throw error;
      router.refresh();
    } catch {setError("Could not dismiss reminder.");}
    finally {setPending(null);}
  }
  if(!notifications.length)return null;
  return <div className="rounded-2xl bg-white p-5 shadow-sm">
    <h2 className="font-display text-xl font-semibold">Reminders</h2>
    <AnimatedList items={notifications.map(n=>({id:n.id,title:<div className="flex w-full min-w-0 items-center justify-between gap-3 text-sm"><p className="min-w-0 break-words">{n.goal_id?<Link href={`/goals/${n.goal_id}`} className="text-spark font-medium">{n.message}</Link>:n.message}</p><button disabled={pending!==null} onClick={()=>dismiss(n.id)} className="shrink-0 rounded-full bg-mist px-3 py-1 font-medium disabled:opacity-50">Dismiss</button></div>}))} interactive={false} ariaLabel="Reminders" frame={false} theme="light" width="100%" maxHeight={380} showGradients={false} selectOnHover={false} enableArrowNavigation={false} animateOnce animation="slide" className="mt-2" renderItem={item=>typeof item==="string"?item:item.title}/>
    {error&&<p role="alert" className="text-sm text-spark">{error}</p>}
  </div>;
}
