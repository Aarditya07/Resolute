"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";

export default function LeaveCircle({id,user,owner}:{id:string;user:string;owner:boolean}) {
  const router=useRouter();
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function leave(){
    if(!window.confirm(owner?"Delete this circle for all members? Their personal goals will remain.":"Leave this circle? Your personal goals will remain.")) return;
    setPending(true);setError("");
    try {
      const supabase=createClient();
      const result=owner?await supabase.from("circles").delete().eq("id",id).eq("owner_id",user).select("id").single():await supabase.from("circle_members").delete().eq("circle_id",id).eq("user_id",user);
      if(result.error)throw result.error;
      router.push("/circles");router.refresh();
    } catch {setError("Could not update membership.");setPending(false);}
  }
  return <div><button disabled={pending} onClick={leave} className="text-sm font-medium text-spark disabled:opacity-50">{owner?"Delete circle":"Leave circle"}</button>{error&&<p role="alert" className="text-sm text-spark">{error}</p>}</div>;
}
