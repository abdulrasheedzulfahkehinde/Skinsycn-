import crypto from "crypto";
import { Router, type IRouter, type Request, type Response } from "express";
import { db, usersTable, paymentTransactionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  InitiatePaymentBody,
  InitiatePaymentResponse,
  GetPaymentStatusResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY ?? "";
const ACTIVATION_AMOUNT = 50000;

router.post("/payment/initiate", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = InitiatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { email } = parsed.data;
  const callbackUrl = typeof req.query.callbackUrl === "string" ? req.query.callbackUrl : undefined;
  const reference = `skinsync_${req.user.id}_${Date.now()}`;

  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: ACTIVATION_AMOUNT,
        reference,
        callback_url: callbackUrl,
        metadata: { userId: req.user.id },
      }),
    });

    const data = (await response.json()) as {
      status: boolean;
      data?: { authorization_url: string; reference: string };
      message?: string;
    };

    if (!data.status || !data.data) {
      req.log.error({ data }, "Paystack init failed");
      res.status(502).json({ error: data.message ?? "Payment initiation failed" });
      return;
    }

    await db.insert(paymentTransactionsTable).values({
      userId: req.user.id,
      reference,
      status: "pending",
      amount: String(ACTIVATION_AMOUNT),
      gateway: "paystack",
    });

    res.json(
      InitiatePaymentResponse.parse({
        authorizationUrl: data.data.authorization_url,
        reference: data.data.reference,
      }),
    );
  } catch (err) {
    req.log.error({ err }, "Paystack initiate error");
    res.status(500).json({ error: "Payment service unavailable" });
  }
});

router.post("/payment/webhook", async (req: Request, res: Response) => {
  const signature = req.headers["x-paystack-signature"];
  const hash = crypto
    .createHmac("sha512", PAYSTACK_SECRET)
    .update(JSON.stringify(req.body))
    .digest("hex");

  if (hash !== signature) {
    res.status(401).json({ error: "Invalid signature" });
    return;
  }

  const event = req.body as {
    event: string;
    data: { reference: string; status: string; metadata?: { userId?: string } };
  };

  if (event.event === "charge.success") {
    const { reference, metadata } = event.data;

    await db
      .update(paymentTransactionsTable)
      .set({ status: "success" })
      .where(eq(paymentTransactionsTable.reference, reference));

    const userId = metadata?.userId;
    if (userId) {
      await db
        .update(usersTable)
        .set({ paymentStatus: "paid", paidAt: new Date() })
        .where(eq(usersTable.id, userId));
    }
  }

  res.json({ received: true });
});

router.get("/payment/verify/:reference", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const reference = String(req.params.reference);

  try {
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
      },
    );
    const data = (await response.json()) as {
      status: boolean;
      data?: { status: string; metadata?: { userId?: string } };
    };

    if (data.status && data.data?.status === "success") {
      const userId = data.data.metadata?.userId ?? req.user.id;
      await db
        .update(usersTable)
        .set({ paymentStatus: "paid", paidAt: new Date() })
        .where(eq(usersTable.id, userId));

      await db
        .update(paymentTransactionsTable)
        .set({ status: "success" })
        .where(eq(paymentTransactionsTable.reference, String(reference)));
    }

    res.json({ status: data.data?.status ?? "unknown" });
  } catch (err) {
    req.log.error({ err }, "Paystack verify error");
    res.status(500).json({ error: "Verification failed" });
  }
});

router.get("/payment/status", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user.id));

  res.json(
    GetPaymentStatusResponse.parse({
      status: user?.paymentStatus ?? "unpaid",
      paidAt: user?.paidAt ? user.paidAt.toISOString() : null,
    }),
  );
});

export default router;
