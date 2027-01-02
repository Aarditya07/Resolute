"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { field, primaryBtn } from "@/components/ui";
import type { Circle } from "@/lib/progress";

export default function GoalSharing({id,circles,shares}:{id:string;circles:Circle[];shares:{circle_id:string;visibility:string}[]}) {
  const router = useRouter();
  const [pending,setPending] = useState(false);
  const [error,setError] = useState("");
  async function change(circle:string, visibility:string) {
    setPending(true);setError("");
    try {
      const supabase = createClient();
      const existing = shares.find(s=>s.circle_id===circle);
      const result = visibility==="private"
        ? await supabase.from("circle_goals").delete().eq("goal_id",id).eq("circle_id",circle)
        : existing ? await supabase.from("circle_goals").update({visibility}).eq("goal_id",id).eq("circle_id",circle)
        : await supabase.from("circle_goals").insert({goal_id:id,circle_id:circle,visibility});
      if(result.error) throw result.error;
      router.refresh();
    } catch {setError("Could not change sharing. Please try again.");}
    finally {setPending(false);}
  }
  async function remove() {
    if(!window.confirm("Delete this resolution and its check-ins and journal? This cannot be undone.")) return;
    setPending(true);setError("");
    try {
      const {error} = await createClient().from("goals").delete().eq("id",id);
      if(error) throw error;
      router.push("/dashboard");router.refresh();
    } catch {setError("Could not delete resolution.");setPending(false);}
  }
  return <div className="rounded-2xl bg-white p-5 shadow-sm space-y-3">
    <h2 className="font-display text-xl font-semibold">Sharing</h2>
    {!circles.length && <p className="text-sm text-ink/60">Join a circle to share this resolution.</p>}
    {circles.map(c=><label key={c.id} className="block text-sm font-medium">{c.name}
      <select disabled={pending} value={shares.find(s=>s.circle_id===c.id)?.visibility ?? "private"} onChange={e=>change(c.id,e.target.value)} className={field}>
        <option value="private">Private</option><option value="progress">Progress only</option><option value="full">Progress and notes</option>
      </select>
    </label>)}
    <button disabled={pending} onClick={remove} className={primaryBtn+" disabled:opacity-50"}>Delete resolution</button>
    {error && <p role="alert" className="text-sm text-spark">{error}</p>}
  </div>;
}
