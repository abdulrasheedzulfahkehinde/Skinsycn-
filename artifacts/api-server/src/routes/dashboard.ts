import { Router, type IRouter, type Request, type Response } from "express";
import { db, usersTable, userChallengesTable, challengesTable, ordersTable, productsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { GetDashboardSummaryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

function toIso(d: Date | string | null | undefined): string {
  if (!d) return new Date().toISOString();
  return d instanceof Date ? d.toISOString() : d;
}

function serializeProduct(p: {
  id: number;
  name: string;
  description: string;
  price: unknown;
  imageUrl: string | null;
  skinConditions: unknown;
  stockLevel: number;
  inStock: boolean;
  averageRating: unknown;
  reviewCount: number;
  createdAt: Date | string;
}) {
  return {
    ...p,
    price: parseFloat(String(p.price)),
    averageRating: p.averageRating ? parseFloat(String(p.averageRating)) : null,
    createdAt: toIso(p.createdAt),
  };
}

router.get("/dashboard/summary", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user.id));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [activeChallenge] = await db
    .select()
    .from(userChallengesTable)
    .where(
      and(
        eq(userChallengesTable.userId, req.user.id),
        eq(userChallengesTable.status, "active"),
      ),
    );

  let activeChallengeData = null;
  if (activeChallenge) {
    const [challenge] = await db
      .select()
      .from(challengesTable)
      .where(eq(challengesTable.id, activeChallenge.challengeId));

    activeChallengeData = {
      id: activeChallenge.id,
      userId: activeChallenge.userId,
      challengeId: activeChallenge.challengeId,
      currentDay: activeChallenge.currentDay,
      streakDays: activeChallenge.streakDays,
      completedDays: activeChallenge.completedDays,
      status: activeChallenge.status,
      startDate: toIso(activeChallenge.startDate),
      challenge: challenge
        ? {
            id: challenge.id,
            name: challenge.name,
            description: challenge.description,
            durationDays: challenge.durationDays,
            targetConditions: challenge.targetConditions as string[],
            createdAt: toIso(challenge.createdAt),
          }
        : undefined,
      progressPercent: challenge
        ? Math.round(
            (activeChallenge.completedDays / challenge.durationDays) * 100,
          )
        : 0,
    };
  }

  const recentOrders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.userId, req.user.id))
    .orderBy(desc(ordersTable.createdAt))
    .limit(3);

  const recommendedProducts = await db
    .select()
    .from(productsTable)
    .limit(4);

  res.json(
    GetDashboardSummaryResponse.parse({
      paymentStatus: user.paymentStatus,
      activeChallenge: activeChallengeData ?? undefined,
      streakDays: activeChallenge?.streakDays ?? 0,
      progressPercent: activeChallengeData?.progressPercent ?? 0,
      recommendedProducts: recommendedProducts.map(serializeProduct),
      recentOrders: recentOrders.map((o) => ({
        ...o,
        totalAmount: String(o.totalAmount),
        createdAt: toIso(o.createdAt),
        updatedAt: o.updatedAt ? toIso(o.updatedAt) : undefined,
      })),
    }),
  );
});

export default router;
