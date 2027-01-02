import Link from "next/link";
import { notFound } from "next/navigation";
import { context } from "@/lib/data";
import AdminFeedbackStatus from "@/components/AdminFeedbackStatus";
import { feedbackCategories, feedbackPages, feedbackStatuses, type FeedbackItem, type FeedbackSummary } from "@/lib/feedback";

export const dynamic = "force-dynamic";
export const metadata = {title:"User feedback | Resolute admin"};

export default async function AdminFeedback({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const ctx=await context();
  if (!ctx.isAdmin) notFound();
  const params=await searchParams;
  const status=typeof params.status==="string" && (params.status==="all"||Object.hasOwn(feedbackStatuses,params.status))?params.status:"new";
  const category=typeof params.category==="string" && (params.category==="all"||Object.hasOwn(feedbackCategories,params.category))?params.category:"all";
  const index=typeof params.offset==="string"?Number(params.offset):0;
  const offset=Number.isInteger(index)&&index>=0&&index<=1000000?Math.floor(index/50)*50:0;
  const [summary,list]=await Promise.all([
    ctx.supabase.rpc("admin_feedback_summary"),
    ctx.supabase.rpc("admin_feedback_list",{p_status:status,p_category:category,p_offset:offset}),
  ]);
  if(summary.error||list.error||!summary.data||!list.data) throw new Error("Could not load feedback");
  const stats=summary.data as FeedbackSummary;
  const items=list.data as FeedbackItem[];
  const href=(overrides:Record<string,string|number>={})=>"/admin/feedback?"+new URLSearchParams({status,category,offset:String(offset),...Object.fromEntries(Object.entries(overrides).map(([key,value])=>[key,String(value)]))}).toString();
  const format=(value:string)=>new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:ctx.settings.timezone}).format(new Date(value));
  const summaries=[["All submissions",stats.total],["New",stats.new],["In progress",stats.in_progress],["Resolved",stats.resolved]] as const;
  return (
    <section className="space-y-6 pt-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm font-medium text-ink/60">Back to admin dashboard</Link>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">User feedback</h1>
          <p className="mt-1 text-sm text-ink/65">Private reviews, bugs and feature requests.</p>
        </div>
        <Link href={href()} className="rounded-full border-2 border-ink/15 bg-white px-4 py-2 text-sm font-semibold">Refresh</Link>
      </header>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaries.map(([label,value])=><article key={label} className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-xs font-medium text-ink/60 sm:text-sm">{label}</p><p className="mt-2 font-display text-3xl font-bold tabular-nums">{value.toLocaleString("en-IN")}</p></article>)}
      </div>
      <article className="rounded-2xl bg-white p-5 shadow-sm">
        <p className="text-sm text-ink/60">Average rating</p>
        <p className="mt-1 font-display text-3xl font-bold text-amber-700">{stats.average_rating===null?"—":Number(stats.average_rating).toFixed(2)+"/5"}</p>
        <p className="mt-1 text-xs text-ink/60">From {stats.rating_count} rated submission{stats.rating_count===1?"":"s"}</p>
      </article>
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Inbox</h2>
        <nav aria-label="Feedback status filter" className="my-4 flex flex-wrap gap-2">
          {Object.entries({...feedbackStatuses,all:"All"}).map(([key,label])=><Link key={key} href={href({status:key,offset:0})} aria-current={key===status?"page":undefined} className={"rounded-full px-3 py-1.5 text-sm font-medium "+(key===status?"bg-ink text-white":"bg-mist")}>{label}</Link>)}
        </nav>
        <form method="get" action="/admin/feedback" className="mb-4 flex flex-wrap items-center gap-2">
          <input type="hidden" name="status" value={status}/>
          <label className="text-sm font-medium">Category
            <select name="category" defaultValue={category} className="ml-2 max-w-full rounded-lg border border-ink/20 bg-white p-2 text-sm">
              {Object.entries({all:"All categories",...feedbackCategories}).map(([key,label])=><option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <button type="submit" className="rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold">Apply filter</button>
        </form>
        {items.length===0 && <p className="rounded-xl bg-mist p-4 text-sm text-ink/65">No feedback matches these filters.</p>}
        <div className="space-y-4">
          {items.map(item=><article key={item.id} className="space-y-3 rounded-xl border border-ink/10 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><h3 className="break-words font-semibold">{feedbackCategories[item.category]}</h3><p className="text-xs text-ink/60">{feedbackPages[item.affected_page]} · {format(item.created_at)}</p></div>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold">{feedbackStatuses[item.status]}</span>
            </div>
            <blockquote className="whitespace-pre-wrap break-words rounded-lg bg-mist p-3 text-sm">{item.message}</blockquote>
            <p className="break-words text-sm text-ink/70">From {item.display_name}{item.rating!==null?" · "+item.rating+"/5":" · Not rated"}</p>
            <Link href={"/admin?q="+encodeURIComponent(item.user_id)+"#users"} className="inline-block text-xs font-medium text-spark underline underline-offset-2">View submitting account</Link>
            {item.reviewed_at&&<p className="text-xs text-ink/60">Updated {format(item.reviewed_at)}</p>}
            <AdminFeedbackStatus key={item.id+item.status} id={item.id} status={item.status}/>
          </article>)}
        </div>
        {(offset>0||items.length===50)&&<nav aria-label="Feedback pages" className="mt-4 flex gap-3 text-sm font-semibold">{offset>0&&<Link href={href({offset:offset-50})}>Previous</Link>}{items.length===50&&<Link href={href({offset:offset+50})}>Next</Link>}</nav>}
      </section>
    </section>
  );
}
