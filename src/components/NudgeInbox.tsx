"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import AnimatedList from "@/components/react-bits/AnimatedList";
import {createClient} from "@/lib/supabase/client";
export default function NudgeInbox({nudges}:{nudges:{id:string;sender:string;circleId:string;circleName:string}[]}) {
  const router=useRouter();
  const [pending,setPending]=useState<string|null>(null);
  const [error,setError]=useState("");
  async function read(id:string) {
    setPending(id);setError("");
    try {
      const {error}=await createClient().from("nudges").update({read_at:new Date().toISOString()}).eq("id",id);
      if(error)throw error;
      router.refresh();
    } catch {setError("Could not dismiss nudge.");}
    finally {setPending(null);}
  }
  if(!nudges.length)return null;
  return <div className="rounded-2xl bg-white p-5 shadow-sm">
    <h2 className="font-display text-xl font-semibold">Friend nudges</h2>
    <AnimatedList items={nudges.map(n=>({id:n.id,title:<div className="flex w-full min-w-0 items-center justify-between gap-3 text-sm"><p className="min-w-0 break-words"><b>{n.sender}</b> nudged you in <Link className="text-spark" href={`/circles?circle=${n.circleId}`}>{n.circleName}</Link>.</p><button disabled={pending!==null} onClick={()=>read(n.id)} className="shrink-0 rounded-full bg-mist px-3 py-1 font-medium disabled:opacity-50">Dismiss</button></div>}))} interactive={false} ariaLabel="Friend nudges" frame={false} theme="light" width="100%" maxHeight={380} showGradients={false} selectOnHover={false} enableArrowNavigation={false} animateOnce animation="slide" className="mt-2" renderItem={item=>typeof item==="string"?item:item.title}/>
    {error&&<p role="alert" className="text-sm text-spark">{error}</p>}
  </div>;
}
