export type GoalRow = {
  id: string; user_id: string; title: string; category: string;
  frequency: "daily" | "weekly"; target: number; unit: string;
  start_date: string; end_date: string; remind_at: string | null;
};
export type Checkin = { id: string; goal_id: string; user_id: string; date: string; value: number };
export type JournalEntry = { id: string; goal_id: string; user_id: string; date: string; note: string; created_at: string };
export type GoalPlan = { why: string; first_step: string; obstacle: string; backup_plan: string };
export function journalTimestamp(createdAt: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone, day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(new Date(createdAt));
}
export function mergeJournalEntries(...lists: JournalEntry[][]) {
  const entries = new Map<string, JournalEntry>();
  for (const list of lists) for (const entry of list) entries.set(entry.id, entry);
  return [...entries.values()].sort((a,b) => Date.parse(b.created_at)-Date.parse(a.created_at) || b.id.localeCompare(a.id));
}
export type Circle = { id: string; name: string; owner_id: string; invite_code: string };
export type Settings = {
  remind_at: string; quiet_from: string; quiet_to: string; timezone: string;
  push: boolean; email: boolean; weekly: boolean; in_app: boolean;
};
export const defaultSettings: Settings = {
  remind_at: "20:00", quiet_from: "22:00", quiet_to: "07:00", timezone: "UTC",
  push: false, email: false, weekly: true, in_app: true,
};

export function localDate(timeZone = "UTC", now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function shiftDate(date: string, days: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function dayIndex(date: string) {
  return Math.round((Date.parse(date) - Date.parse(date.slice(0, 4) + "-01-01")) / 86400000);
}
export function daysInYear(year: number) {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
}
export function periodStart(date: string, frequency: GoalRow["frequency"]) {
  if (frequency === "daily") return date;
  return shiftDate(date, -((new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7));
}
export function summarize(goal: GoalRow, checkins: Checkin[], today: string) {
  const eligible = checkins.filter(c => c.date >= goal.start_date && c.date <= goal.end_date && c.date <= today && c.value > 0);
  const done = eligible.reduce((sum, c) => sum + c.value, 0);
  const period = periodStart(today, goal.frequency);
  const periods = new Set(eligible.map(c => periodStart(c.date, goal.frequency)));
  const active = today >= goal.start_date && today <= goal.end_date;
  const checkedThisPeriod = periods.has(period);
  const lastDate = today > goal.end_date ? goal.end_date : today;
  let cursor = periodStart(lastDate, goal.frequency);
  const step = goal.frequency === "weekly" ? 7 : 1;
  if (!periods.has(cursor) && active) cursor = shiftDate(cursor, -step);
  let streak = 0;
  while (periods.has(cursor)) {
    streak++;
    cursor = shiftDate(cursor, -step);
  }
  return {
    done, pct: Math.min(100, Math.round(done / goal.target * 100)),
    streak, active, checkedThisPeriod, todayValue: eligible.find(c => c.date === today)?.value ?? 0,
  };
}
export function targetLabel(goal: GoalRow) {
  return `${goal.target} ${goal.unit} by ${goal.end_date}`;
}
