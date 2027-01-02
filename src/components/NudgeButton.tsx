"use client";
import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import FoldSend from "@/components/react-bits/FoldSend";

export default function NudgeButton({name,circle,recipient}:{name:string;circle:string;recipient:string}) {
  const [sent,setSent]=useState(false);
  const [error,setError]=useState("");
  const sentRef=useRef(false);
  async function send() {
    if (sentRef.current) return;
    setError("");
    const {error}=await createClient().rpc("send_nudge",{p_circle:circle,p_recipient:recipient});
    if(error) throw error;
    sentRef.current=true;
  }
  return <span className="inline-flex max-w-full flex-col items-start">
    {sent?<span role="status" className="rounded-full bg-done/10 px-3 py-2 text-xs font-semibold text-done">{name} nudged</span>:<FoldSend onSend={send} onSuccess={()=>setSent(true)} onError={()=>setError("Could not send nudge.")} label="Nudge" pendingLabel="Sending" successLabel="Sent" retryLabel="Retry" background="#EEF2F7" color="#12233F" successColor="#0E9F8E" errorColor="#B91C1C" width={112} height={36} radius={18} />}
    {error&&<span role="alert" className="mt-1 text-xs text-spark">{error}</span>}
  </span>;
}
