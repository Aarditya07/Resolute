"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminReportActions({ reportId, status, commentId, hidden }: { reportId: string; status: string; commentId: string | null; hidden: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function decide(decision: "dismiss" | "hide" | "restore") {
    if (pending) return;
    const message = decision === "hide" ? "Hide this comment from all circle members? You can restore it later." : decision === "restore" ? "Restore this comment to the circle?" : "Dismiss this report without hiding the comment?";
    if (!window.confirm(message)) return;
    setPending(true); setError("");
    try {
      const { error } = await createClient().rpc("admin_review_report", { p_report: reportId, p_decision: decision });
      if (error) throw error;
      router.refresh();
    } catch { setError("Could not apply that decision. Refresh and try again."); }
    finally { setPending(false); }
  }
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-2 text-sm">
      {status === "pending" && <button disabled={pending} type="button" onClick={() => decide("dismiss")} className="rounded-full border border-ink/20 px-3 py-1.5 font-semibold disabled:opacity-50">Dismiss report</button>}
      {status === "pending" && commentId && !hidden && <button disabled={pending} type="button" onClick={() => decide("hide")} className="rounded-full bg-ink px-3 py-1.5 font-semibold text-white disabled:opacity-50">Hide comment</button>}
      {status === "hidden" && commentId && hidden && <button disabled={pending} type="button" onClick={() => decide("restore")} className="rounded-full border border-done/40 px-3 py-1.5 font-semibold text-done disabled:opacity-50">Restore comment</button>}
    </div>
    {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
  </div>;
}
