import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/users/notifications", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const rows = await db.execute(
    sql`SELECT reminder_enabled FROM users WHERE id = ${req.user.id} LIMIT 1`,
  );
  const row = rows.rows?.[0] as { reminder_enabled?: boolean } | undefined;
  res.json({ reminderEnabled: row?.reminder_enabled ?? false });
});

router.post("/users/notifications", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { reminderEnabled } = req.body as { reminderEnabled?: boolean };
  if (typeof reminderEnabled !== "boolean") {
    res.status(400).json({ error: "reminderEnabled must be a boolean" });
    return;
  }

  await db.execute(
    sql`UPDATE users SET reminder_enabled = ${reminderEnabled}, updated_at = NOW() WHERE id = ${req.user.id}`,
  );

  res.json({ reminderEnabled });
});

export default router;
