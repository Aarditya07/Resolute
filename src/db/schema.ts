import { randomUUID } from "crypto";
import { sql } from "drizzle-orm";
import { integer, primaryKey, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";

// Small helpers so every table has an id and a created-at time
const id = () => text("id").primaryKey().$defaultFn(() => randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`);

/* ---------- People and sign-in (shaped for Auth.js, added in the next step) ---------- */

export const users = sqliteTable("user", {
  id: id(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "timestamp_ms" }),
  image: text("image"),
  createdAt: createdAt(),
});

export const accounts = sqliteTable(
  "account",
  {
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })]
);

export const sessions = sqliteTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
});

export const verificationTokens = sqliteTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })]
);

/* ---------- Resolutions and check-ins ---------- */

export const goals = sqliteTable("goal", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").notNull().default("Other"),
  frequency: text("frequency", { enum: ["daily", "weekly"] }).notNull().default("daily"),
  target: integer("target").notNull().default(1), // e.g. 20
  unit: text("unit").notNull().default("times"), // e.g. "books"
  startDate: text("start_date").notNull(), // YYYY-MM-DD
  endDate: text("end_date").notNull(), // YYYY-MM-DD
  remindAt: text("remind_at"), // "20:00"
  createdAt: createdAt(),
});

export const checkins = sqliteTable(
  "checkin",
  {
    id: id(),
    goalId: text("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(), // the user's own calendar day, YYYY-MM-DD
    value: integer("value").notNull().default(1),
    note: text("note"),
    mood: text("mood"),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.goalId, t.date)] // one check-in per goal per day
);

/* ---------- Circles (the "blend" with friends) ---------- */

export const circles = sqliteTable("circle", {
  id: id(),
  name: text("name").notNull(),
  inviteCode: text("invite_code").notNull().unique(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

export const circleMembers = sqliteTable(
  "circle_member",
  {
    circleId: text("circle_id").notNull().references(() => circles.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "member"] }).notNull().default("member"),
    joinedAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.circleId, t.userId] })]
);

// A goal shared into a circle, and how much of it friends can see
export const circleGoals = sqliteTable(
  "circle_goal",
  {
    circleId: text("circle_id").notNull().references(() => circles.id, { onDelete: "cascade" }),
    goalId: text("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
    visibility: text("visibility", { enum: ["progress", "full"] }).notNull().default("progress"),
  },
  (t) => [primaryKey({ columns: [t.circleId, t.goalId] })]
);

export const reactions = sqliteTable(
  "reaction",
  {
    id: id(),
    checkinId: text("checkin_id").notNull().references(() => checkins.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    emoji: text("emoji").notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.checkinId, t.userId, t.emoji)]
);

export const comments = sqliteTable("comment", {
  id: id(),
  checkinId: text("checkin_id").notNull().references(() => checkins.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: createdAt(),
});

/* ---------- Reminders ---------- */

export const reminderSettings = sqliteTable("reminder_settings", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  remindAt: text("remind_at").notNull().default("20:00"),
  quietFrom: text("quiet_from").notNull().default("22:00"),
  quietTo: text("quiet_to").notNull().default("07:00"),
  timezone: text("timezone").notNull().default("UTC"),
  push: integer("push", { mode: "boolean" }).notNull().default(true),
  email: integer("email", { mode: "boolean" }).notNull().default(false),
  weekly: integer("weekly", { mode: "boolean" }).notNull().default(true),
  lastWeeklySentAt: integer("last_weekly_sent_at", { mode: "timestamp" }),
});

export const pushSubscriptions = sqliteTable("push_subscription", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: createdAt(),
});