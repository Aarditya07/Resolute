"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminAccountAction({ userId, name, suspended }: { userId: string; name: string; suspended: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const action = suspended ? "Reinstate" : "Suspend";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending || !reason.trim()) return;
    if (!window.confirm(`${action} ${name}'s Resolute account?`)) return;
    setPending(true); setError("");
    try {
      const { error } = await createClient().rpc("admin_set_suspension", {
        p_user: userId, p_suspended: !suspended, p_reason: reason.trim(),
      });
      if (error) throw error;
      setOpen(false); setReason(""); router.refresh();
    } catch { setError("Could not update this account. Check your administrator access and try again."); }
    finally { setPending(false); }
  }

  return (
    <div className="text-sm">
      {!open ? <button type="button" onClick={() => setOpen(true)} className={`rounded-full border px-3 py-1.5 font-semibold ${suspended ? "border-done/40 text-done" : "border-red-300 text-red-700"}`}>{action}</button> :
        <form onSubmit={submit} className="mt-2 space-y-2 rounded-lg border border-ink/10 bg-mist p-3">
          <label htmlFor={`suspension-${userId}`} className="block text-xs font-semibold">{action} {name}: reason (required)</label>
          <textarea id={`suspension-${userId}`} required maxLength={500} value={reason} onChange={e => setReason(e.target.value)} disabled={pending} rows={2} className="w-full rounded-lg border border-ink/15 p-2 text-sm" />
          <p className="text-xs text-ink/70">{suspended ? "Restores application access. Existing records are preserved." : "Blocks all application reads and writes immediately, including existing sessions. No data is deleted."}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={() => { setOpen(false); setError(""); }} className="rounded-full px-3 py-1.5">Cancel</button>
            <button type="submit" disabled={pending || !reason.trim()} className="rounded-full bg-ink px-3 py-1.5 font-semibold text-white disabled:opacity-50">{pending ? "Saving…" : `Confirm ${action.toLowerCase()}`}</button>
          </div>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </form>}
    </div>
  );
}
