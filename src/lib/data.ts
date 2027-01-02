import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { defaultSettings, localDate, type Settings, type GoalRow, type Checkin, type JournalEntry, type Circle } from "@/lib/progress";

export async function context() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");
  const user = data.user;
  const access = await supabase.rpc("account_access");
  if (access.error || typeof access.data?.active !== "boolean") throw new Error("Could not verify account access");
  if (!access.data.active) redirect("/suspended");
  const isAdmin = access.data.admin === true;
  const settingsResult = await supabase.from("reminder_settings").select("remind_at,quiet_from,quiet_to,timezone,push,email,weekly,in_app").eq("user_id", user.id).maybeSingle();
  if (settingsResult.error) throw new Error("Could not load reminder settings");
  const settings: Settings = settingsResult.data ?? defaultSettings;
  return { supabase, user, isAdmin, settings, hasSettings: !!settingsResult.data, today: localDate(settings.timezone) };
}
export type Context = Awaited<ReturnType<typeof context>>;
export async function allRows<T>(fetch: (from: number, to: number) => PromiseLike<{data: T[] | null; error: unknown}>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await fetch(from, from + 499);
    if (error || !data) throw new Error("Could not load Resolute data");
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}
export function myGoals({supabase,user}: Context) {
  return allRows<GoalRow>((from,to) => supabase.from("goals").select("*").eq("user_id", user.id).order("created_at", {ascending:false}).order("id").range(from,to));
}
export function myCheckins({supabase,user}: Context, goalId?: string) {
  return allRows<Checkin>((from,to) => {
    let q = supabase.from("checkins").select("*").eq("user_id",user.id);
    if (goalId) q = q.eq("goal_id",goalId);
    return q.order("date",{ascending:false}).order("id").range(from,to);
  });
}
export function myJournal({supabase,user}: Context, goalId?: string, date?: string) {
  return allRows<JournalEntry>((from,to) => {
    let q = supabase.from("journal_entries").select("*").eq("user_id",user.id);
    if (goalId) q = q.eq("goal_id",goalId);
    if (date) q = q.eq("date",date);
    return q.order("created_at",{ascending:false}).order("id",{ascending:false}).range(from,to);
  });
}
export function myCircles({supabase}: Context) {
  return allRows<Circle>((from,to) => supabase.from("circles").select("*").order("created_at").order("id").range(from,to));
}
