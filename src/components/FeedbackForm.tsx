"use client";

import { useId, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { feedbackCategories, feedbackPages, type FeedbackCategory, type FeedbackPage } from "@/lib/feedback";

export default function FeedbackForm() {
  const id = useId();
  const requestId = useRef<string | null>(null);
  const [open,setOpen] = useState(false);
  const [category,setCategory] = useState<FeedbackCategory>("bug");
  const [page,setPage] = useState<FeedbackPage>("dashboard");
  const [rating,setRating] = useState(0);
  const [message,setMessage] = useState("");
  const [pending,setPending] = useState(false);
  const [sent,setSent] = useState(false);
  const [error,setError] = useState("");

  function edited() { requestId.current = null; setError(""); }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending || !message.trim()) return;
    setPending(true); setError("");
    try {
      requestId.current ??= crypto.randomUUID();
      const { data, error } = await createClient().rpc("submit_feedback", {
        p_request_id: requestId.current, p_category: category, p_page: page,
        p_rating: rating || null, p_message: message.trim(),
      });
      if (error || !data) {
        setError(error?.code === "P0001" ? "You've reached the feedback limit. Try again in an hour." : "Could not send feedback. Your message is still here; please try again.");
        return;
      }
      setMessage(""); setRating(0); requestId.current=null; setSent(true); setOpen(false);
    } catch { setError("Could not send feedback. Your message is still here; please try again."); }
    finally { setPending(false); }
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm" aria-label="Feedback and bug reports">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold">Help improve Resolute</h2>
          <p className="mt-1 text-sm text-ink/65">Tell us about a bug, request a feature, or share a review.</p>
        </div>
        <button type="button" aria-expanded={open} aria-controls={id+"-form"} onClick={()=>{setOpen(v=>!v);setSent(false);}} className="rounded-full border-2 border-ink/15 px-4 py-2 text-sm font-semibold hover:border-spark hover:text-spark">
          {open ? "Close feedback" : sent ? "Send more feedback" : "Give feedback"}
        </button>
      </div>
      {sent && <p role="status" className="mt-3 rounded-xl bg-done/10 p-3 text-sm font-semibold text-done">Thanks! Your feedback has been sent to the administrator.</p>}
      {open && <form id={id+"-form"} onSubmit={submit} className="mt-5 space-y-4 border-t border-ink/10 pt-5">
        <fieldset disabled={pending} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Feedback type
              <select value={category} onChange={e=>{setCategory(e.target.value as FeedbackCategory);edited();}} className="mt-1 w-full rounded-xl border border-ink/20 bg-white p-3 text-sm font-normal">
                {Object.entries(feedbackCategories).map(([key,label])=><option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Affected page
              <select value={page} onChange={e=>{setPage(e.target.value as FeedbackPage);edited();}} className="mt-1 w-full rounded-xl border border-ink/20 bg-white p-3 text-sm font-normal">
                {Object.entries(feedbackPages).map(([key,label])=><option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">Rate your experience <span className="font-normal text-ink/60">(optional)</span></legend>
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={n+" star"+(n===1?"":"s")} aria-pressed={rating===n} onClick={()=>{setRating(n===rating?0:n);edited();}} className={"rounded-lg p-1 text-3xl leading-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-spark "+(n<=rating?"text-amber-600":"text-ink/25")}><span aria-hidden="true">★</span></button>)}
              <span className="ml-2 text-sm text-ink/60">{rating?rating+"/5":"Not rated"}</span>
              {rating>0 && <button type="button" onClick={()=>{setRating(0);edited();}} className="ml-2 text-xs underline">Clear rating</button>}
            </div>
          </fieldset>
          <label className="block text-sm font-semibold">Your feedback
            <textarea required maxLength={2000} rows={4} value={message} onChange={e=>{setMessage(e.target.value);edited();}} placeholder="What happened, or what could be better?" className="mt-1 w-full resize-y rounded-xl border border-ink/20 p-3 text-sm font-normal"/>
          </label>
          <p className="text-xs text-ink/60">Private to the administrator, with your account name and submission time. Please don&apos;t include passwords or other sensitive information.</p>
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-ink/50">{message.length}/2000</span>
          <button disabled={pending||!message.trim()} className="rounded-full bg-spark px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{pending?"Sending…":"Submit feedback"}</button>
        </div>
      </form>}
    </section>
  );
}
