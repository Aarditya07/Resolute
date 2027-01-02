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

/** Use only positive, in-range, non-future check-ins on this goal. */
function validHistory(goal: GoalRow, checkins: Checkin[], today: string) {
  return checkins.filter(c => c.goal_id === goal.id && c.user_id === goal.user_id && c.value > 0 && c.date >= goal.start_date && c.date <= goal.end_date && c.date <= today);
}

export function bestStreak(goal: GoalRow, checkins: Checkin[], today: string) {
  const periods = [...new Set(validHistory(goal, checkins, today).map(c => periodStart(c.date, goal.frequency)))].sort();
  let best = 0, current = 0, previous = "";
  for (const date of periods) {
    current = previous && date === shiftDate(previous, goal.frequency === "weekly" ? 7 : 1) ? current + 1 : 1;
    best = Math.max(best, current);
    previous = date;
  }
  return best;
}

/** Daily totals for the latest 30 calendar dates of the goal, including real zero days. */
export function activityHistory(goal: GoalRow, checkins: Checkin[], today: string) {
  const end = today < goal.end_date ? today : goal.end_date;
  if (end < goal.start_date) return [];
  const start = [goal.start_date, shiftDate(end, -29)].sort()[1];
  const daily = new Map<string, number>();
  for (const c of validHistory(goal, checkins, today)) daily.set(c.date, (daily.get(c.date) ?? 0) + c.value);
  const result: {date: string; value: number}[] = [];
  for (let date = start; date <= end; date = shiftDate(date, 1)) result.push({date, value: daily.get(date) ?? 0});
  return result;
}

export function getAchievements(goals: GoalRow[], checkins: Checkin[], today: string) {
  let bestDaily = 0, bestWeekly = 0, completed = 0;
  const byGoal = new Map<string, Checkin[]>();
  for (const c of checkins) { const list = byGoal.get(c.goal_id) ?? []; list.push(c); byGoal.set(c.goal_id, list); }
  for (const goal of goals) {
    const history = byGoal.get(goal.id) ?? [];
    const streak = bestStreak(goal, history, today);
    if (goal.frequency === "daily") bestDaily = Math.max(bestDaily, streak);
    else bestWeekly = Math.max(bestWeekly, streak);
    if (validHistory(goal, history, today).reduce((total,c)=>total+c.value,0) >= goal.target) completed++;
  }
  return [
    {id:"first-week", title:"Momentum", description:"7-day streak on one goal", progress:bestDaily, target:7, color:"#0E9F8E"},
    {id:"thirty-days", title:"Unstoppable", description:"30-day streak on one goal", progress:bestDaily, target:30, color:"#F5B83D"},
    {id:"four-weeks", title:"Steady rhythm", description:"4-week streak on one goal", progress:bestWeekly, target:4, color:"#E8467C"},
    {id:"first-finish", title:"Promise kept", description:"Complete your first resolution", progress:completed, target:1, color:"#F5B83D"},
  ];
}
