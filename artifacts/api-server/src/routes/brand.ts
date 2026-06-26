import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { brandInfoTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/brand/info", async (_req: Request, res: Response) => {
  const rows = await db.select().from(brandInfoTable).limit(1);
  const info = rows[0] ?? { id: 0, founderStory: null, socialHandles: {}, storeAddress: null };
  res.json(info);
});

router.put("/brand/info", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const user = req.user as { isAdmin?: boolean };
  if (!user.isAdmin) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const { founderStory, socialHandles, storeAddress } = req.body as {
    founderStory?: string;
    socialHandles?: Record<string, string>;
    storeAddress?: string;
  };

  const rows = await db.select().from(brandInfoTable).limit(1);

  if (rows.length === 0) {
    const [created] = await db
      .insert(brandInfoTable)
      .values({ founderStory: founderStory ?? null, socialHandles: socialHandles ?? {}, storeAddress: storeAddress ?? null })
      .returning();
    res.json(created);
  } else {
    const [updated] = await db
      .update(brandInfoTable)
      .set({ founderStory: founderStory ?? null, socialHandles: socialHandles ?? {}, storeAddress: storeAddress ?? null, updatedAt: new Date() })
      .returning();
    res.json(updated);
  }
});

export default router;
