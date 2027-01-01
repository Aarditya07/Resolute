"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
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
    <ul className="mt-3 space-y-2">{notifications.map(n=><li key={n.id} className="flex items-center justify-between gap-3 text-sm"><p>{n.goal_id?<Link href={`/goals/${n.goal_id}`} className="text-spark font-medium">{n.message}</Link>:n.message}</p><button disabled={pending!==null} onClick={()=>dismiss(n.id)} className="rounded-full bg-mist px-3 py-1 font-medium disabled:opacity-50">Dismiss</button></li>)}</ul>
    {error&&<p role="alert" className="text-sm text-spark">{error}</p>}
  </div>;
}
