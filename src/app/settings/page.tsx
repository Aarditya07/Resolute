import SettingsForm from "@/components/SettingsForm";
import { context } from "@/lib/data";
export const dynamic="force-dynamic";
export default async function Settings() {
  const ctx=await context();
  const {data,error}=await ctx.supabase.from("profiles").select("display_name").eq("id",ctx.user.id).single();
  if(error||!data)throw new Error("Could not load profile");
  return <SettingsForm initial={ctx.settings} hasSettings={ctx.hasSettings} name={data.display_name} userId={ctx.user.id}/>;
}
