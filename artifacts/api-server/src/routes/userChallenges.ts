import { Router, type IRouter, type Request, type Response } from "express";
import { db, userChallengesTable, challengesTable, dayProgressTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  StartUserChallengeBody,
  CompleteChallengeDayBody,
  CompleteChallengeDayResponse,
  GetActiveUserChallengeResponse,
  GetUserChallengeProgressResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/user-challenges/active", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [active] = await db
    .select()
    .from(userChallengesTable)
    .where(
      and(
        eq(userChallengesTable.userId, req.user.id),
        eq(userChallengesTable.status, "active"),
      ),
    );

  if (!active) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }

  const [challenge] = await db
    .select()
    .from(challengesTable)
    .where(eq(challengesTable.id, active.challengeId));

  res.json(
    GetActiveUserChallengeResponse.parse({
      ...active,
      challenge: challenge ?? null,
      progressPercent: challenge
        ? Math.round((active.completedDays / challenge.durationDays) * 100)
        : 0,
    }),
  );
});

router.post("/user-challenges/start", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = StartUserChallengeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { challengeId } = parsed.data;

  await db
    .update(userChallengesTable)
    .set({ status: "abandoned" })
    .where(
      and(
        eq(userChallengesTable.userId, req.user.id),
        eq(userChallengesTable.status, "active"),
      ),
    );

  const [userChallenge] = await db
    .insert(userChallengesTable)
    .values({
      userId: req.user.id,
      challengeId,
      currentDay: 1,
      streakDays: 0,
      completedDays: 0,
      status: "active",
    })
    .returning();

  res.status(201).json(userChallenge);
});

router.post(
  "/user-challenges/:userChallengeId/complete-day",
  async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const userChallengeId = parseInt(String(req.params.userChallengeId));
    if (isNaN(userChallengeId)) {
      res.status(400).json({ error: "Invalid user challenge ID" });
      return;
    }

    const parsed = CompleteChallengeDayBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const dayNumber = parseInt(String(req.params.dayNumber ?? "1"));
    const { morningDone, eveningDone } = parsed.data;

    const [userChallenge] = await db
      .select()
      .from(userChallengesTable)
      .where(
        and(
          eq(userChallengesTable.id, userChallengeId),
          eq(userChallengesTable.userId, req.user.id),
        ),
      );

    if (!userChallenge) {
      res.status(404).json({ error: "User challenge not found" });
      return;
    }

    const [existingProgress] = await db
      .select()
      .from(dayProgressTable)
      .where(
        and(
          eq(dayProgressTable.userChallengeId, userChallengeId),
          eq(dayProgressTable.dayNumber, dayNumber),
        ),
      );

    if (existingProgress) {
      await db
        .update(dayProgressTable)
        .set({
          morningDone: morningDone ?? existingProgress.morningDone,
          eveningDone: eveningDone ?? existingProgress.eveningDone,
          completedAt:
            (morningDone ?? existingProgress.morningDone) &&
            (eveningDone ?? existingProgress.eveningDone)
              ? new Date()
              : null,
        })
        .where(eq(dayProgressTable.id, existingProgress.id));
    } else {
      await db.insert(dayProgressTable).values({
        userChallengeId,
        dayNumber,
        morningDone: morningDone ?? false,
        eveningDone: eveningDone ?? false,
        completedAt:
          (morningDone ?? false) && (eveningDone ?? false) ? new Date() : null,
      });
    }

    const allProgress = await db
      .select()
      .from(dayProgressTable)
      .where(eq(dayProgressTable.userChallengeId, userChallengeId));

    const completedDays = allProgress.filter(
      (p) => p.morningDone && p.eveningDone,
    ).length;

    const [challenge] = await db
      .select()
      .from(challengesTable)
      .where(eq(challengesTable.id, userChallenge.challengeId));

    const nextDay = Math.min(
      dayNumber + 1,
      challenge?.durationDays ?? dayNumber + 1,
    );
    const isCompleted =
      challenge && completedDays >= challenge.durationDays;

    await db
      .update(userChallengesTable)
      .set({
        completedDays,
        streakDays: completedDays,
        currentDay: isCompleted ? nextDay - 1 : nextDay,
        status: isCompleted ? "completed" : "active",
      })
      .where(eq(userChallengesTable.id, userChallengeId));

    res.json(
      CompleteChallengeDayResponse.parse({
        success: true,
        completedDays,
        streakDays: completedDays,
      }),
    );
  },
);

router.get(
  "/user-challenges/:userChallengeId/progress",
  async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const userChallengeId = parseInt(String(req.params.userChallengeId));
    if (isNaN(userChallengeId)) {
      res.status(400).json({ error: "Invalid user challenge ID" });
      return;
    }

    const [userChallenge] = await db
      .select()
      .from(userChallengesTable)
      .where(
        and(
          eq(userChallengesTable.id, userChallengeId),
          eq(userChallengesTable.userId, req.user.id),
        ),
      );

    if (!userChallenge) {
      res.status(404).json({ error: "User challenge not found" });
      return;
    }

    const progress = await db
      .select()
      .from(dayProgressTable)
      .where(eq(dayProgressTable.userChallengeId, userChallengeId));

    const [challenge] = await db
      .select()
      .from(challengesTable)
      .where(eq(challengesTable.id, userChallenge.challengeId));

    res.json(
      GetUserChallengeProgressResponse.parse({
        userChallenge,
        progress,
        progressPercent: challenge
          ? Math.round(
              (userChallenge.completedDays / challenge.durationDays) * 100,
            )
          : 0,
      }),
    );
  },
);

export default router;
