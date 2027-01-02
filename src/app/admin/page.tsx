import Link from "next/link";
import { notFound } from "next/navigation";
import { context } from "@/lib/data";
import type { FeedbackSummary } from "@/lib/feedback";
import AdminAccountAction from "@/components/AdminAccountAction";
import AdminReportActions from "@/components/AdminReportActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin dashboard | Resolute" };

type Overview = {
  registered_users: number; confirmed_users: number; active_users_7d: number;
  goals: number; checkins: number; circles: number; pending_reports: number; suspended_users: number;
  reminders: { status: string; last_run?: string }; checked_at: string;
};
type Member = {
  user_id: string; display_name: string; created_at: string; last_sign_in_at: string | null;
  is_admin: boolean; suspended: boolean; suspension_reason: string | null; suspended_at: string | null;
};
type Report = {
  id: string; comment_id: string | null; author_id: string | null; author_name: string;
  snapshot: string; reason: string; status: string; created_at: string; reviewed_at: string | null; is_hidden: boolean;
};
type Activity = { id: string; action: string; reason: string; created_at: string; target_name: string };
const statuses = ["pending", "hidden", "dismissed", "restored", "all"];
const reasonLabels: Record<string, string> = { spam: "Spam", harassment: "Harassment", inappropriate: "Inappropriate content", other: "Other" };
const actionLabels: Record<string, string> = { suspend: "Suspended account", reinstate: "Reinstated account", dismiss_report: "Dismissed report", hide_comment: "Hid comment", restore_comment: "Restored comment" };

function formatDate(value?: string | null) {
  return value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value)) + " UTC" : "—";
}
function offset(value: string | string[] | undefined) {
  const n = typeof value === "string" ? Number(value) : 0;
  return Number.isSafeInteger(n) && n >= 0 && n <= 1000000 ? Math.floor(n / 50) * 50 : 0;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await context();
  if (!ctx.isAdmin) notFound();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim().slice(0,100) : "";
  const status = typeof params.status === "string" && statuses.includes(params.status) ? params.status : "pending";
  const userOffset = offset(params.users);
  const reportOffset = offset(params.reports);
  const [overview, accounts, reports, activity, feedback] = await Promise.all([
    ctx.supabase.rpc("admin_overview"),
    ctx.supabase.rpc("admin_users", { p_query: search, p_offset: userOffset }),
    ctx.supabase.rpc("admin_reports", { p_status: status, p_offset: reportOffset }),
    ctx.supabase.rpc("admin_activity"),
    ctx.supabase.rpc("admin_feedback_summary"),
  ]);
  if ([overview, accounts, reports, activity].some(r => r.error || r.data == null)) throw new Error("Could not load administrator data");
  const stats = overview.data as Overview;
  const members = accounts.data as Member[];
  const queue = reports.data as Report[];
  const audit = activity.data as Activity[];
  const metrics = [
    ["Registered users", stats.registered_users],
    ["Verified users", stats.confirmed_users],
    ["Active · last 7 days", stats.active_users_7d],
    ["Resolutions", stats.goals],
    ["Check-ins", stats.checkins],
    ["Circles", stats.circles],
    ["Pending reports", stats.pending_reports],
    ["Suspended accounts", stats.suspended_users],
  ] as const;
  const url = (changes: Record<string, string | number>, anchor = "") => {
    const q = new URLSearchParams({ q: search, status, users: String(userOffset), reports: String(reportOffset) });
    for (const [key,value] of Object.entries(changes)) q.set(key,String(value));
    return `/admin?${q.toString()}${anchor}`;
  };
  const feedbackStats = feedback.error ? null : feedback.data as FeedbackSummary | null;
  return (
    <section className="space-y-7 pt-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm font-medium text-ink/60">Back to my goals</Link>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">Admin dashboard</h1>
          <p className="mt-1 text-sm text-ink/65">Application activity and community moderation.</p>
        </div>
        <Link href={url({})} className="rounded-full border-2 border-ink/15 bg-white px-4 py-2 text-sm font-semibold">Refresh</Link>
      </header>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(([label,value]) => <article key={label} className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-xs font-medium text-ink/60 sm:text-sm">{label}</p><p className="mt-2 font-display text-3xl font-bold tabular-nums">{value.toLocaleString("en-IN")}</p></article>)}
      </div>
      <p className="text-xs text-ink/60">Active users signed in or checked in within the last seven days, excluding suspended accounts. Metrics are live aggregate counts; private journals and plans are not included.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm font-medium text-ink/60">Database</p><p className="mt-2 font-display text-lg font-semibold text-done">Connected</p><p className="mt-2 text-xs text-ink/60">Checked {formatDate(stats.checked_at)}</p></article>
        <article className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm font-medium text-ink/60">In-app reminder scheduler</p><p className={`mt-2 font-display text-lg font-semibold capitalize ${stats.reminders.status === "succeeded" ? "text-done" : "text-ink"}`}>{stats.reminders.status}</p><p className="mt-2 text-xs text-ink/60">Last run: {formatDate(stats.reminders.last_run)}</p></article>
      </div>
      <Link href="/admin/feedback" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm hover:ring-2 hover:ring-spark/50">
        <div><h2 className="font-display text-xl font-semibold">User feedback</h2><p className="mt-1 text-sm text-ink/60">Reviews, bug reports and feature requests.</p></div>
        <div className="flex items-center gap-3">{feedbackStats && <span className="rounded-full bg-sun/20 px-3 py-1 text-sm font-semibold">{feedbackStats.new} new</span>}<span className="text-sm font-semibold text-spark">Open inbox →</span></div>
      </Link>
      <div id="reports" className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Reported comments</h2>
        <p className="mt-1 text-sm text-ink/60">Review only content explicitly reported by circle members. Hiding a comment is reversible.</p>
        <nav aria-label="Report status" className="my-4 flex flex-wrap gap-2">
          {statuses.map(s => <Link key={s} aria-current={s===status ? "page" : undefined} href={url({status:s,reports:0},"#reports")} className={`rounded-full px-3 py-1.5 text-sm font-medium capitalize ${s===status ? "bg-ink text-white" : "bg-mist"}`}>{s}</Link>)}
        </nav>
        {!queue.length && <p className="rounded-xl bg-mist p-4 text-sm text-ink/60">No {status==="all"?"":status+" "}reports.</p>}
        <div className="space-y-3">
          {queue.map(r => <article key={r.id} className="space-y-3 rounded-xl border border-ink/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{r.author_name}</p><span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold capitalize">{r.status}</span></div>
            <p className="text-xs text-ink/60">{reasonLabels[r.reason] ?? r.reason} · {formatDate(r.created_at)}</p>
            <blockquote className="whitespace-pre-wrap break-words rounded-lg bg-mist p-3 text-sm">{r.snapshot}</blockquote>
            {!r.comment_id && <p className="text-xs text-ink/60">The original comment no longer exists.</p>}
            <AdminReportActions reportId={r.id} status={r.status} commentId={r.comment_id} hidden={r.is_hidden}/>
            {r.author_id && <Link href={url({q:r.author_id,users:0},"#users")} className="inline-block text-sm font-medium text-spark underline underline-offset-2">Find reported account</Link>}
          </article>)}
        </div>
        {(reportOffset > 0 || queue.length === 50) && <div className="mt-4 flex gap-3 text-sm font-semibold">{reportOffset>0 && <Link href={url({reports:reportOffset-50},"#reports")}>Previous</Link>}{queue.length===50 && <Link href={url({reports:reportOffset+50},"#reports")}>Next</Link>}</div>}
      </div>
      <div id="users" className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Accounts</h2>
        <p className="mt-1 text-sm text-ink/60">Search by display name or account ID. Suspensions restrict access without deleting anyone&apos;s work.</p>
        <form action="/admin#users" method="get" className="my-4 flex flex-wrap gap-2">
          <input type="hidden" name="status" value={status}/><input type="hidden" name="reports" value={reportOffset}/>
          <label className="sr-only" htmlFor="admin-search">Search accounts</label>
          <input id="admin-search" type="search" name="q" defaultValue={search} maxLength={100} placeholder="Name or account ID" className="min-w-0 flex-1 rounded-lg border border-ink/20 p-2 text-sm"/>
          <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">Search</button>
          {search && <Link href={url({q:"",users:0},"#users")} className="rounded-full border border-ink/20 px-4 py-2 text-sm">Clear</Link>}
        </form>
        {!members.length && <p className="rounded-xl bg-mist p-4 text-sm text-ink/60">No matching accounts.</p>}
        <div className="divide-y divide-ink/10">
          {members.map(m => <article key={m.user_id} className="space-y-2 py-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><p className="break-words font-semibold">{m.display_name}</p><p className="break-all text-xs text-ink/50">{m.user_id}</p></div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${m.is_admin?"bg-sun/20 text-ink":m.suspended?"bg-red-100 text-red-700":"bg-done/10 text-done"}`}>{m.is_admin?"Administrator":m.suspended?"Suspended":"Active"}</span>
            </div>
            <p className="text-xs text-ink/60">Joined {formatDate(m.created_at)} · Last sign-in {formatDate(m.last_sign_in_at)}</p>
            {m.suspended&&<p className="break-words text-sm text-ink/70">Reason: {m.suspension_reason}</p>}
            {!m.is_admin && <AdminAccountAction key={m.user_id+String(m.suspended)} userId={m.user_id} name={m.display_name} suspended={m.suspended}/>}
          </article>)}
        </div>
        {(userOffset > 0 || members.length === 50) && <div className="mt-4 flex gap-3 text-sm font-semibold">{userOffset>0 && <Link href={url({users:userOffset-50},"#users")}>Previous</Link>}{members.length===50 && <Link href={url({users:userOffset+50},"#users")}>Next</Link>}</div>}
      </div>
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Recent moderation activity</h2>
        {!audit.length && <p className="mt-3 text-sm text-ink/60">No moderation actions yet.</p>}
        <ul className="mt-3 divide-y divide-ink/10">
          {audit.map(a => <li key={a.id} className="py-3"><p className="text-sm font-semibold">{actionLabels[a.action] ?? a.action} · {a.target_name}</p>{a.reason && <p className="break-words text-sm text-ink/70">{a.reason}</p>}<p className="text-xs text-ink/50">{formatDate(a.created_at)}</p></li>)}
        </ul>
      </div>
    </section>
  );
}
