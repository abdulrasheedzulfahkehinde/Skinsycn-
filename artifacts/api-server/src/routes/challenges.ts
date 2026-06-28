import { Router, type IRouter, type Request, type Response } from "express";
import { db, challengesTable, challengeDaysTable, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import OpenAI from "openai";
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

function getOpenAI(): OpenAI {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// Generate a single challenge day's content using AI
async function generateDayContent(
  challenge: { name: string; description: string; targetConditions: unknown },
  dayNumber: number,
  totalDays: number,
): Promise<{ title: string; morningRoutine: string; eveningRoutine: string; tips: string }> {
  const conditions = Array.isArray(challenge.targetConditions)
    ? (challenge.targetConditions as string[]).join(", ")
    : "general skincare";

  const prompt = `You are a professional skincare routine designer for "Lola Natural Skincare".
Create Day ${dayNumber} of ${totalDays} content for the "${challenge.name}" challenge targeting: ${conditions}.

Respond with valid JSON only (no markdown):
{
  "title": "short inspiring day title (e.g. Day ${dayNumber}: Cleanse & Restore)",
  "morningRoutine": "step-by-step morning routine, 3-4 steps, concise",
  "eveningRoutine": "step-by-step evening routine, 3-4 steps, concise",
  "tips": "one practical tip for today specific to the skin conditions"
}`;

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    max_tokens: 400,
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw);
  return {
    title: parsed.title ?? `Day ${dayNumber}`,
    morningRoutine: parsed.morningRoutine ?? "Cleanse gently, apply toner, moisturize.",
    eveningRoutine: parsed.eveningRoutine ?? "Double cleanse, apply serum, moisturize.",
    tips: parsed.tips ?? "Stay consistent with your routine for best results.",
  };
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

    let [day] = await db
      .select()
      .from(challengeDaysTable)
      .where(
        and(
          eq(challengeDaysTable.challengeId, challengeId),
          eq(challengeDaysTable.dayNumber, dayNumber),
        ),
      );

    // Auto-generate day content with AI if not yet in DB
    if (!day && process.env.OPENAI_API_KEY) {
      const [challenge] = await db
        .select()
        .from(challengesTable)
        .where(eq(challengesTable.id, challengeId));

      if (!challenge) {
        res.status(404).json({ error: "Challenge not found" });
        return;
      }

      try {
        const generated = await generateDayContent(challenge, dayNumber, challenge.durationDays);
        [day] = await db
          .insert(challengeDaysTable)
          .values({
            challengeId,
            dayNumber,
            title: generated.title,
            morningRoutine: generated.morningRoutine,
            eveningRoutine: generated.eveningRoutine,
            tips: generated.tips,
            recommendedProductIds: [],
          })
          .returning();
      } catch (err) {
        req.log.warn({ err }, "Failed to AI-generate challenge day content");
      }
    }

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
