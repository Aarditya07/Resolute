"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ReportComment({ commentId }: { commentId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("spam");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true); setError(false);
    try {
      const { error } = await createClient().rpc("report_comment", { p_comment: commentId, p_reason: reason });
      if (error) throw error;
      setSent(true); setOpen(false);
    } catch { setError(true); }
    finally { setPending(false); }
  }

  if (sent) return <p role="status" className="mt-1 text-xs font-medium text-done">Reported for review.</p>;
  return (
    <div className="mt-1">
      {!open ? <button type="button" className="text-xs text-ink/60 underline underline-offset-2 hover:text-spark" onClick={() => setOpen(true)}>Report comment</button> :
        <form onSubmit={submit} className="mt-2 space-y-2 rounded-lg border border-ink/10 bg-white p-3">
          <label htmlFor={`reason-${commentId}`} className="block text-xs font-semibold">Why are you reporting this?</label>
          <select id={`reason-${commentId}`} value={reason} onChange={e => setReason(e.target.value)} disabled={pending} className="w-full rounded-lg border border-ink/20 p-2">
            <option value="spam">Spam</option><option value="harassment">Harassment</option><option value="inappropriate">Inappropriate content</option><option value="other">Other</option>
          </select>
          <p className="text-xs text-ink/60">The reported comment and reason will be sent to the administrator for review.</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={pending} onClick={() => setOpen(false)} className="rounded-full border border-ink/20 px-3 py-1.5">Cancel</button>
            <button disabled={pending} className="rounded-full bg-ink px-3 py-1.5 font-semibold text-white disabled:opacity-50">{pending ? "Sending…" : "Submit report"}</button>
          </div>
          {error && <p role="alert" className="text-xs text-red-700">Could not submit the report. The comment may no longer be available.</p>}
        </form>}
    </div>
  );
}
