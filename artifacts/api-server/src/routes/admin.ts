import { Router, type IRouter, type Request, type Response } from "express";
import { db, usersTable, productsTable, ordersTable, userChallengesTable, challengesTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import {
  AdminListProductsResponse,
  AdminCreateProductBody,
  AdminUpdateProductBody,
  AdminUpdateProductResponse,
  AdminListUsersResponse,
  AdminListOrdersResponse,
  AdminUpdateOrderBody,
  AdminUpdateOrderResponse,
  AdminListChallengesResponse,
  AdminCreateChallengeBody,
  GetAdminStatsResponse,
} from "@workspace/api-zod";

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
  updatedAt?: Date | string | null;
}) {
  return {
    ...p,
    price: parseFloat(String(p.price)),
    averageRating: p.averageRating ? parseFloat(String(p.averageRating)) : null,
    createdAt: toIso(p.createdAt),
  };
}

function requireAdmin(req: Request, res: Response): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  const user = req.user as { id: string; isAdmin?: boolean };
  if (!user.isAdmin) {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}

router.get("/admin/products", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const products = await db.select().from(productsTable);
  res.json(AdminListProductsResponse.parse(products.map(serializeProduct)));
});

router.post("/admin/products", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const parsed = AdminCreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const [product] = await db
    .insert(productsTable)
    .values({
      ...parsed.data,
      price: String(parsed.data.price),
      skinConditions: parsed.data.skinConditions ?? [],
    })
    .returning();

  res.status(201).json(serializeProduct(product));
});

router.put("/admin/products/:productId", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const productId = parseInt(String(req.params.productId));
  if (isNaN(productId)) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const parsed = AdminUpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.price !== undefined) {
    updateData.price = String(parsed.data.price);
  }

  const [updated] = await db
    .update(productsTable)
    .set({ ...updateData, updatedAt: new Date() })
    .where(eq(productsTable.id, productId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(AdminUpdateProductResponse.parse(serializeProduct(updated)));
});

router.delete("/admin/products/:productId", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const productId = parseInt(String(req.params.productId));
  if (isNaN(productId)) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  await db.delete(productsTable).where(eq(productsTable.id, productId));
  res.status(204).end();
});

router.get("/admin/users", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const users = await db.select().from(usersTable);
  res.json(
    AdminListUsersResponse.parse(
      users.map((u) => ({
        id: u.id,
        email: u.email ?? null,
        firstName: u.firstName ?? null,
        lastName: u.lastName ?? null,
        paymentStatus: u.paymentStatus,
        isAdmin: u.isAdmin,
        createdAt: toIso(u.createdAt),
      })),
    ),
  );
});

router.get("/admin/orders", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const orders = await db.select().from(ordersTable);
  res.json(
    AdminListOrdersResponse.parse(
      orders.map((o) => ({
        ...o,
        totalAmount: String(o.totalAmount),
        createdAt: toIso(o.createdAt),
        updatedAt: o.updatedAt ? toIso(o.updatedAt) : undefined,
      })),
    ),
  );
});

router.patch("/admin/orders/:orderId", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const orderId = parseInt(String(req.params.orderId));
  if (isNaN(orderId)) {
    res.status(400).json({ error: "Invalid order ID" });
    return;
  }

  const parsed = AdminUpdateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const [updated] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(ordersTable.id, orderId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(
    AdminUpdateOrderResponse.parse({
      ...updated,
      totalAmount: String(updated.totalAmount),
      createdAt: toIso(updated.createdAt),
      updatedAt: updated.updatedAt ? toIso(updated.updatedAt) : undefined,
    }),
  );
});

router.get("/admin/challenges", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const challenges = await db.select().from(challengesTable);
  res.json(AdminListChallengesResponse.parse(challenges.map((c) => ({
    ...c,
    createdAt: toIso(c.createdAt),
  }))));
});

router.post("/admin/challenges", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const parsed = AdminCreateChallengeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const [challenge] = await db
    .insert(challengesTable)
    .values({
      ...parsed.data,
      targetConditions: parsed.data.targetConditions ?? [],
    })
    .returning();

  res.status(201).json({ ...challenge, createdAt: toIso(challenge.createdAt) });
});

router.delete("/admin/challenges/:challengeId", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const challengeId = parseInt(String(req.params.challengeId));
  if (isNaN(challengeId)) {
    res.status(400).json({ error: "Invalid challenge ID" });
    return;
  }

  await db.delete(challengesTable).where(eq(challengesTable.id, challengeId));
  res.json({ success: true });
});

router.post("/admin/promote", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { password } = req.body as { password?: string };
  const adminPassword = process.env.VITE_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD ?? "";

  if (!adminPassword || password !== adminPassword) {
    res.status(403).json({ error: "Invalid admin password" });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set({ isAdmin: true })
    .where(eq(usersTable.id, (req.user as { id: string }).id))
    .returning();

  res.json({ success: true, isAdmin: updated?.isAdmin ?? true });
});

router.get("/admin/stats", async (req: Request, res: Response) => {
  if (!requireAdmin(req, res)) return;

  const [
    usersResult,
    paidUsersResult,
    ordersResult,
    revenueResult,
    activeChallengesResult,
    productsResult,
  ] = await Promise.all([
    db.select({ count: count() }).from(usersTable),
    db
      .select({ count: count() })
      .from(usersTable)
      .where(eq(usersTable.paymentStatus, "paid")),
    db.select({ count: count() }).from(ordersTable),
    db.select({ total: sql<string>`coalesce(sum(total_amount), 0)` }).from(ordersTable),
    db
      .select({ count: count() })
      .from(userChallengesTable)
      .where(eq(userChallengesTable.status, "active")),
    db.select({ count: count() }).from(productsTable),
  ]);

  res.json(
    GetAdminStatsResponse.parse({
      totalUsers: usersResult[0]?.count ?? 0,
      paidUsers: paidUsersResult[0]?.count ?? 0,
      totalOrders: ordersResult[0]?.count ?? 0,
      totalRevenue: revenueResult[0]?.total ?? "0",
      activeChallengers: activeChallengesResult[0]?.count ?? 0,
      totalProducts: productsResult[0]?.count ?? 0,
    }),
  );
});

export default router;
