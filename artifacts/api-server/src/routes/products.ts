import { Router, type IRouter, type Request, type Response } from "express";
import { db, productsTable, reviewsTable } from "@workspace/db";
import { eq, ilike, sql } from "drizzle-orm";
import {
  ListProductsResponse,
  GetProductResponse,
  ListProductReviewsResponse,
  CreateProductReviewBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/products", async (req: Request, res: Response) => {
  const { skinCondition, search } = req.query;

  let products = await db.select().from(productsTable);

  if (skinCondition && typeof skinCondition === "string") {
    products = products.filter((p) =>
      (p.skinConditions as string[]).includes(skinCondition),
    );
  }

  if (search && typeof search === "string") {
    const lower = search.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(lower) ||
        p.description.toLowerCase().includes(lower),
    );
  }

  res.json(ListProductsResponse.parse(products.map((p) => ({
    ...p,
    price: parseFloat(String(p.price)),
    averageRating: p.averageRating ? parseFloat(String(p.averageRating)) : null,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
  }))));
});

router.get("/products/:productId", async (req: Request, res: Response) => {
  const productId = parseInt(String(req.params.productId));
  if (isNaN(productId)) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(
    GetProductResponse.parse({
      ...product,
      price: parseFloat(String(product.price)),
      averageRating: product.averageRating ? parseFloat(String(product.averageRating)) : null,
      createdAt: product.createdAt instanceof Date ? product.createdAt.toISOString() : product.createdAt,
    }),
  );
});

router.get("/products/:productId/reviews", async (req: Request, res: Response) => {
  const productId = parseInt(String(req.params.productId));
  if (isNaN(productId)) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const reviews = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.productId, productId));

  res.json(ListProductReviewsResponse.parse(reviews));
});

router.post("/products/:productId/reviews", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const productId = parseInt(String(req.params.productId));
  if (isNaN(productId)) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const parsed = CreateProductReviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { rating, comment } = parsed.data;
  const user = req.user;
  const userName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "Anonymous";

  await db.insert(reviewsTable).values({
    productId,
    userId: user.id,
    userName,
    rating,
    comment,
  });

  const reviews = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.productId, productId));

  const avgRating =
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  await db
    .update(productsTable)
    .set({
      averageRating: String(avgRating.toFixed(2)),
      reviewCount: reviews.length,
    })
    .where(eq(productsTable.id, productId));

  res.status(201).json({ success: true });
});

export default router;
