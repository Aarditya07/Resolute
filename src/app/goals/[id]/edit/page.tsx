import { notFound } from "next/navigation";
import GoalForm from "@/components/GoalForm";
import { context } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function EditGoal({params}:{params:{id:string}}) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) notFound();
  const ctx = await context();
  const {data,error} = await ctx.supabase.from("goals").select("*").eq("id",params.id).eq("user_id",ctx.user.id).maybeSingle();
  if (error) throw new Error("Could not load resolution");
  if (!data) notFound();
  return <GoalForm today={ctx.today} circles={[]} goal={data} />;
}
