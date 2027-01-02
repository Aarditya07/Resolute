"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { feedbackStatuses, type FeedbackStatus } from "@/lib/feedback";

export default function AdminFeedbackStatus({id,status}:{id:string;status:FeedbackStatus}) {
  const [next,setNext] = useState(status);
  const [pending,setPending] = useState(false);
  const [error,setError] = useState(false);
  const [saved,setSaved] = useState(false);
  const router = useRouter();

  async function submit(event:React.FormEvent) {
    event.preventDefault();
    if (pending||next===status) return;
    setPending(true);setError(false);setSaved(false);
    try {
      const { error } = await createClient().rpc("admin_feedback_status",{p_id:id,p_status:next});
      if (error) throw error;
      setSaved(true);router.refresh();
    } catch {setError(true);}
    finally {setPending(false);}
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <label className="text-sm font-medium">Status
        <select aria-label="Feedback status" value={next} disabled={pending} onChange={e=>{setNext(e.target.value as FeedbackStatus);setSaved(false);setError(false);}} className="ml-2 rounded-lg border border-ink/15 bg-white p-2 text-sm">
          {Object.entries(feedbackStatuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <button disabled={pending||next===status} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending?"Saving…":"Save status"}</button>
      {saved && <span role="status" className="text-xs text-done">Saved.</span>}
      {error && <span role="alert" className="text-xs text-red-700">Unable to save status.</span>}
    </form>
  );
}
