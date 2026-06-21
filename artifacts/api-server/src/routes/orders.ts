import { Router, type IRouter, type Request, type Response } from "express";
import { db, ordersTable, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListOrdersResponse,
  CreateOrderBody,
  GetOrderResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toIso(d: Date | string | null | undefined): string {
  if (!d) return new Date().toISOString();
  return d instanceof Date ? d.toISOString() : d;
}

function serializeOrder(o: {
  id: number;
  userId: string;
  status: string;
  totalAmount: unknown;
  shippingName: string;
  shippingAddress: string;
  shippingPhone: string;
  items: unknown;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}) {
  return {
    ...o,
    totalAmount: String(o.totalAmount),
    createdAt: toIso(o.createdAt),
    updatedAt: o.updatedAt ? toIso(o.updatedAt) : undefined,
  };
}

router.get("/orders", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.userId, req.user.id));

  res.json(ListOrdersResponse.parse(orders.map(serializeOrder)));
});

router.post("/orders", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { items, shippingName, shippingAddress, shippingPhone } = parsed.data;

  const allProducts = await db.select().from(productsTable);
  const productMap = new Map(allProducts.map((p) => [p.id, p]));

  let totalAmount = 0;
  const enrichedItems = items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) throw new Error(`Product ${item.productId} not found`);
    const unitPrice = parseFloat(String(product.price));
    totalAmount += unitPrice * item.quantity;
    return {
      productId: item.productId,
      productName: product.name,
      quantity: item.quantity,
      unitPrice,
    };
  });

  const [order] = await db
    .insert(ordersTable)
    .values({
      userId: req.user.id,
      items: enrichedItems,
      totalAmount: String(totalAmount.toFixed(2)),
      status: "pending",
      shippingName,
      shippingAddress,
      shippingPhone,
    })
    .returning();

  res.status(201).json(serializeOrder(order));
});

router.get("/orders/:orderId", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const orderId = parseInt(String(req.params.orderId));
  if (isNaN(orderId)) {
    res.status(400).json({ error: "Invalid order ID" });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, orderId));

  if (!order || order.userId !== req.user.id) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(GetOrderResponse.parse(serializeOrder(order)));
});

export default router;
