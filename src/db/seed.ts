import { db } from "./index";
import {
  checkins, circleGoals, circleMembers, circles, comments, goals,
  pushSubscriptions, reactions, reminderSettings, users,
} from "./schema";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => iso(new Date(Date.now() - n * 86_400_000));
const daysAhead = (n: number) => iso(new Date(Date.now() + n * 86_400_000));

async function main() {
  // Start clean so the seed can be run again and again
  for (const table of [reactions, comments, checkins, circleGoals, circleMembers, circles, goals, reminderSettings, pushSubscriptions, users]) {
    await db.delete(table);
  }

  const [you, riya, kabir, meera] = await db
    .insert(users)
    .values([
      { id: "demo-you", name: "You", email: "demo@resolute.local" },
      { id: "demo-riya", name: "Riya", email: "riya@resolute.local" },
      { id: "demo-kabir", name: "Kabir", email: "kabir@resolute.local" },
      { id: "demo-meera", name: "Meera", email: "meera@resolute.local" },
    ])
    .returning();

  await db.insert(reminderSettings).values({ userId: you.id, timezone: "Asia/Kolkata" });

  const start = daysAgo(40);
  const end = daysAhead(325);
  const base = { startDate: start, endDate: end, frequency: "daily" as const };

  const [read, run, dsa, riyaRead, kabirRun, meeraGuitar] = await db
    .insert(goals)
    .values([
      { ...base, userId: you.id, title: "Read 20 books", category: "Learning", target: 20, unit: "books" },
      { ...base, userId: you.id, title: "Run 3 times a week", category: "Health", target: 156, unit: "runs", frequency: "weekly" },
      { ...base, userId: you.id, title: "Solve 1 DSA problem daily", category: "Learning", target: 365, unit: "problems" },
      { ...base, userId: riya.id, title: "Read 20 books", category: "Learning", target: 20, unit: "books" },
      { ...base, userId: kabir.id, title: "Run 3 times a week", category: "Health", target: 156, unit: "runs", frequency: "weekly" },
      { ...base, userId: meera.id, title: "Learn guitar", category: "Habits", target: 365, unit: "days" },
    ])
    .returning();

  // Check in on the most recent `count` days
  const rows = (goal: typeof read, count: number, note?: string) =>
    Array.from({ length: count }, (_, i) => ({
      goalId: goal.id,
      userId: goal.userId,
      date: daysAgo(i),
      note: i === 0 ? note : undefined,
    }));

  const inserted = await db
    .insert(checkins)
    .values([
      ...rows(read, 3, "Finished chapter 3. Reading before bed works better than in the morning."),
      ...rows(run, 18),
      ...rows(dsa, 33),
      ...rows(riyaRead, 7, "Finished chapter 3 of Atomic Habits."),
      ...rows(kabirRun, 4, "5 km before breakfast. Legs hurt."),
      ...rows(meeraGuitar, 12, "Played the whole intro without stopping."),
    ])
    .returning();

  const [circle] = await db
    .insert(circles)
    .values({ name: "Hostel gang", inviteCode: "HG-4821", ownerId: you.id })
    .returning();

  await db.insert(circleMembers).values([
    { circleId: circle.id, userId: you.id, role: "owner" },
    { circleId: circle.id, userId: riya.id },
    { circleId: circle.id, userId: kabir.id },
    { circleId: circle.id, userId: meera.id },
  ]);

  await db.insert(circleGoals).values(
    [read, riyaRead, kabirRun, meeraGuitar].map((g) => ({ circleId: circle.id, goalId: g.id, visibility: "full" as const }))
  );

  const first = inserted.find((c) => c.goalId === riyaRead.id);
  if (first) {
    await db.insert(reactions).values({ checkinId: first.id, userId: you.id, emoji: "🔥" });
    await db.insert(comments).values({ checkinId: first.id, userId: kabir.id, body: "Nice! What is the next one?" });
  }

  console.log("Seeded: 4 users, 6 goals,", inserted.length, "check-ins, 1 circle.");
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });