import { pgTable, serial, text, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { challengesTable } from "./challenges";
import { usersTable } from "./auth";

export const userChallengesTable = pgTable("user_challenges", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  challengeId: integer("challenge_id").notNull().references(() => challengesTable.id),
  startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
  currentDay: integer("current_day").notNull().default(1),
  streakDays: integer("streak_days").notNull().default(0),
  completedDays: integer("completed_days").notNull().default(0),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const dayProgressTable = pgTable("day_progress", {
  id: serial("id").primaryKey(),
  userChallengeId: integer("user_challenge_id").notNull().references(() => userChallengesTable.id, { onDelete: "cascade" }),
  dayNumber: integer("day_number").notNull(),
  morningDone: boolean("morning_done").notNull().default(false),
  eveningDone: boolean("evening_done").notNull().default(false),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertUserChallengeSchema = createInsertSchema(userChallengesTable).omit({ id: true, createdAt: true });
export type InsertUserChallenge = z.infer<typeof insertUserChallengeSchema>;
export type UserChallenge = typeof userChallengesTable.$inferSelect;
export type DayProgress = typeof dayProgressTable.$inferSelect;
