"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function NudgeButton({name,circle,recipient}:{name:string;circle:string;recipient:string}) {
  const [sent,setSent]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function send() {
    setPending(true);setError("");
    try {
      const {error}=await createClient().rpc("send_nudge",{p_circle:circle,p_recipient:recipient});
      if(error)throw error;
      setSent(true);
    } catch {setError("Could not send nudge.");}
    finally {setPending(false);}
  }
  return <span><button onClick={send} disabled={sent||pending} className="rounded-full bg-mist px-3 py-1 text-xs font-semibold disabled:text-ink/50">{sent?`${name} nudged`:pending?"Sending…":"Nudge"}</button>{error&&<span role="alert" className="block text-xs text-spark">{error}</span>}</span>;
}
