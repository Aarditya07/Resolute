"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ReportComment from "@/components/ReportComment";

export default function CheckinDiscussion({circle,checkin,cheers,cheered,comments}:{circle:string;checkin:string;cheers:number;cheered:boolean;comments:{id:string;name:string;body:string;canReport:boolean}[]}) {
  const router=useRouter();
  const [open,setOpen]=useState(false);
  const [body,setBody]=useState("");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function cheer() {
    setPending(true);setError("");
    try {
      const supabase=createClient();
      const {data,error:authError}=await supabase.auth.getUser();
      if(authError||!data.user) throw authError??new Error("Sign in");
      const r=cheered ? await supabase.from("reactions").delete().eq("circle_id",circle).eq("checkin_id",checkin).eq("user_id",data.user.id).eq("emoji","👏")
        : await supabase.from("reactions").insert({circle_id:circle,checkin_id:checkin,emoji:"👏"});
      if(r.error) throw r.error;
      router.refresh();
    } catch {setError("Could not save cheer.");}
    finally {setPending(false);}
  }
  async function comment(e:React.FormEvent) {
    e.preventDefault();
    if(!body.trim()) return;
    setPending(true);setError("");
    try {
      const {error}=await createClient().from("comments").insert({circle_id:circle,checkin_id:checkin,body:body.trim()});
      if(error) throw error;
      setBody("");router.refresh();
    } catch {setError("Could not send comment.");}
    finally {setPending(false);}
  }
  return <>
    <div className="mt-3 flex gap-2 text-sm">
      <button disabled={pending} aria-pressed={cheered} onClick={cheer} className={`rounded-full px-3 py-1 ${cheered?"bg-done text-white":"bg-mist"} disabled:opacity-50`}>Cheer {cheers>0?cheers:""}</button>
      <button onClick={()=>setOpen(!open)} className="rounded-full bg-mist px-3 py-1">Comment {comments.length || ""}</button>
    </div>
    {open && <div className="mt-3 space-y-2">
      {comments.map(c=><div key={c.id} className="rounded-lg bg-mist p-2 text-sm"><p className="break-words"><b>{c.name}</b> {c.body}</p>{c.canReport && <ReportComment commentId={c.id}/>}</div>)}
      <form onSubmit={comment} className="flex gap-2"><input className="min-w-0 flex-1 rounded-lg border border-ink/15 p-2 text-sm" value={body} onChange={e=>setBody(e.target.value)} required maxLength={1000} placeholder="Encourage your friend" aria-label="Comment"/><button disabled={pending} className="rounded-full bg-ink px-3 py-1 text-sm text-white disabled:opacity-50">Send</button></form>
    </div>}
    {error&&<p role="alert" className="mt-2 text-sm text-spark">{error}</p>}
  </>;
}
