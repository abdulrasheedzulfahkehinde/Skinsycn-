import { Router, type IRouter, type Request, type Response } from "express";
import { db, challengesTable, challengeDaysTable, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListChallengesResponse,
  GetChallengeResponse,
  GetChallengeDayResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toIso(d: Date | string | null | undefined): string {
  if (!d) return new Date().toISOString();
  return d instanceof Date ? d.toISOString() : d;
}

router.get("/challenges", async (_req: Request, res: Response) => {
  const challenges = await db.select().from(challengesTable);
  res.json(ListChallengesResponse.parse(challenges.map((c) => ({
    ...c,
    createdAt: toIso(c.createdAt),
  }))));
});

router.get("/challenges/:challengeId", async (req: Request, res: Response) => {
  const challengeId = parseInt(String(req.params.challengeId));
  if (isNaN(challengeId)) {
    res.status(400).json({ error: "Invalid challenge ID" });
    return;
  }

  const [challenge] = await db
    .select()
    .from(challengesTable)
    .where(eq(challengesTable.id, challengeId));

  if (!challenge) {
    res.status(404).json({ error: "Challenge not found" });
    return;
  }

  const days = await db
    .select()
    .from(challengeDaysTable)
    .where(eq(challengeDaysTable.challengeId, challengeId));

  res.json(
    GetChallengeResponse.parse({
      ...challenge,
      createdAt: toIso(challenge.createdAt),
      days: days.map((d) => ({
        ...d,
        recommendedProductIds: d.recommendedProductIds ?? [],
      })),
    }),
  );
});

router.get(
  "/challenges/:challengeId/days/:dayNumber",
  async (req: Request, res: Response) => {
    const challengeId = parseInt(String(req.params.challengeId));
    const dayNumber = parseInt(String(req.params.dayNumber));

    if (isNaN(challengeId) || isNaN(dayNumber)) {
      res.status(400).json({ error: "Invalid parameters" });
      return;
    }

    const [day] = await db
      .select()
      .from(challengeDaysTable)
      .where(
        and(
          eq(challengeDaysTable.challengeId, challengeId),
          eq(challengeDaysTable.dayNumber, dayNumber),
        ),
      );

    if (!day) {
      res.status(404).json({ error: "Challenge day not found" });
      return;
    }

    const productIds = day.recommendedProductIds as number[];
    let recommendedProducts: Array<{
      id: number;
      name: string;
      price: string;
      imageUrl: string | null;
    }> = [];

    if (productIds.length > 0) {
      const products = await db
        .select({
          id: productsTable.id,
          name: productsTable.name,
          price: productsTable.price,
          imageUrl: productsTable.imageUrl,
        })
        .from(productsTable);

      recommendedProducts = products
        .filter((p) => productIds.includes(p.id))
        .map((p) => ({ ...p, price: String(p.price) }));
    }

    res.json(
      GetChallengeDayResponse.parse({
        ...day,
        recommendedProductIds: productIds,
        recommendedProducts,
      }),
    );
  },
);

export default router;
