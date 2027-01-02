"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
export default function JoinChallengeButton({circle,goal}:{circle:string;goal:string}){
  const router=useRouter();
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function join(){
    setPending(true);setError("");
    try {
      const {data,error}=await createClient().rpc("join_shared_resolution",{p_circle:circle,p_goal:goal,p_visibility:"progress"});
      if(error||!data)throw error??new Error("Cannot join");
      router.push(`/goals/${data}`);router.refresh();
    } catch {setError("Couldn't join the challenge. Try again.");setPending(false);}
  }
  return <div><button disabled={pending} onClick={join} className="rounded-full border-2 border-ink/20 px-3 py-1 text-xs font-semibold disabled:opacity-50">{pending?"Joining…":"Do this together"}</button>{error&&<p role="alert" className="text-xs text-spark">{error}</p>}</div>;
}
