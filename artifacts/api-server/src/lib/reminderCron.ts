import { schedule } from "node-cron";
import { db } from "@workspace/db";
import { usersTable, userChallengesTable, challengesTable, challengeDaysTable } from "@workspace/db";
import { eq, and, isNotNull } from "drizzle-orm";
import { sendReminderEmail } from "./email";

const APP_URL = process.env.APP_URL || "https://skinsync.replit.app";

async function sendDailyReminders() {
  console.info("[reminder-cron] Starting daily reminder run");

  // Find all users with reminders enabled and an active challenge
  const usersWithChallenges = await db
    .select({
      userId: usersTable.id,
      email: usersTable.email,
      firstName: usersTable.firstName,
      userChallengeId: userChallengesTable.id,
      currentDay: userChallengesTable.currentDay,
      challengeId: userChallengesTable.challengeId,
      challengeName: challengesTable.name,
    })
    .from(usersTable)
    .innerJoin(
      userChallengesTable,
      and(
        eq(userChallengesTable.userId, usersTable.id),
        eq(userChallengesTable.status, "active"),
      ),
    )
    .innerJoin(challengesTable, eq(challengesTable.id, userChallengesTable.challengeId))
    .where(
      and(
        eq((usersTable as any).reminderEnabled, true),
        isNotNull(usersTable.email),
      ),
    );

  console.info(`[reminder-cron] Found ${usersWithChallenges.length} users to remind`);

  for (const user of usersWithChallenges) {
    if (!user.email) continue;

    // Try to find today's routine content
    const [dayContent] = await db
      .select({ morningRoutine: challengeDaysTable.morningRoutine })
      .from(challengeDaysTable)
      .where(
        and(
          eq(challengeDaysTable.challengeId, user.challengeId),
          eq(challengeDaysTable.dayNumber, user.currentDay),
        ),
      );

    const morningRoutine =
      dayContent?.morningRoutine ?? "Cleanse, tone, and moisturize your skin.";

    const sent = await sendReminderEmail({
      to: user.email,
      firstName: user.firstName ?? "Beautiful",
      challengeName: user.challengeName,
      dayNumber: user.currentDay,
      morningRoutine,
      appUrl: APP_URL,
    });

    if (sent) {
      console.info(`[reminder-cron] Sent reminder to ${user.email} (Day ${user.currentDay})`);
    }
  }

  console.info("[reminder-cron] Daily reminder run complete");
}

export function startReminderCron() {
  // Run daily at 8:00 AM West Africa Time (UTC+1) = 07:00 UTC
  schedule("0 7 * * *", sendDailyReminders, { timezone: "UTC" });
  console.info("[reminder-cron] Daily reminder cron scheduled (08:00 WAT)");
}
