import { Router, type IRouter, type Request, type Response } from "express";
import { db, storeLocationsTable } from "@workspace/db";
import { ListStoreLocationsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/store-locations", async (_req: Request, res: Response) => {
  const locations = await db.select().from(storeLocationsTable);
  res.json(
    ListStoreLocationsResponse.parse(
      locations.map((l) => ({
        ...l,
        latitude: l.latitude ? parseFloat(String(l.latitude)) : null,
        longitude: l.longitude ? parseFloat(String(l.longitude)) : null,
      })),
    ),
  );
});

export default router;
