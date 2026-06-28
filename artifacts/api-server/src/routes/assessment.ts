import { Router, type IRouter, type Request, type Response } from "express";
import { db, assessmentsTable, chatMessagesTable, productsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateAssessmentBody,
  GetLatestAssessmentResponse,
  CreatePhotoAssessmentBody,
  SendChatbotMessageBody,
  SendChatbotMessageResponse,
  GetChatHistoryResponse,
} from "@workspace/api-zod";
import OpenAI from "openai";

const router: IRouter = Router();

function getOpenAI(): OpenAI {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const LOLA_BRAND_URL = "https://lola-natural-skin-care.p.tawk.email";

const SYSTEM_PROMPT = `You are Lola, an expert AI skincare consultant for Lola Natural Skincare.
You help users understand their skin type and conditions, and recommend Lola Natural Skincare products tailored to their needs.
Be warm, empathetic, and professional. Ask focused clarifying questions about their skin concerns.
Focus on: skin type (oily/dry/combination/sensitive/normal), conditions (acne/hyperpigmentation/dryness/sensitivity/aging/uneven tone).
Keep responses concise but informative. After 2-3 exchanges with enough information, provide a clear skin diagnosis and product recommendations.
At the end of your assessment, always invite the user to explore the full Lola Natural Skincare range and connect with the team at ${LOLA_BRAND_URL} for personalized product guidance and support.`;

router.post("/assessment", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreateAssessmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { skinCondition, symptoms } = parsed.data;

  let aiResponse: string | null = null;

  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = getOpenAI();
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `My skin condition is: ${skinCondition}. My symptoms are: ${symptoms}`,
          },
        ],
        max_tokens: 500,
      });
      aiResponse = completion.choices[0]?.message?.content ?? null;
    } catch (err) {
      req.log.warn({ err }, "OpenAI assessment error — saving without AI response");
    }
  }

  const [assessment] = await db
    .insert(assessmentsTable)
    .values({
      userId: req.user.id,
      type: "text",
      skinCondition,
      symptoms,
      aiResponse,
    })
    .returning();

  const products = await db.select().from(productsTable).limit(3);

  res.status(201).json({
    ...assessment,
    recommendedProducts: products.map((p) => ({
      ...p,
      price: String(p.price),
      averageRating: p.averageRating ? String(p.averageRating) : null,
    })),
  });
});

router.get("/assessment/latest", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [assessment] = await db
    .select()
    .from(assessmentsTable)
    .where(eq(assessmentsTable.userId, req.user.id))
    .orderBy(desc(assessmentsTable.createdAt))
    .limit(1);

  if (!assessment) {
    res.status(404).json({ error: "No assessment found" });
    return;
  }

  res.json(GetLatestAssessmentResponse.parse(assessment));
});

router.post("/assessment/photo", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  // Accept either base64Data (direct upload) or photoUrl (legacy)
  const { base64Data, contentType, photoUrl } = req.body as {
    base64Data?: string;
    contentType?: string;
    photoUrl?: string;
  };

  if (!base64Data && !photoUrl) {
    res.status(400).json({ error: "Either base64Data or photoUrl is required" });
    return;
  }

  let aiResponse: string | null = null;

  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = getOpenAI();

      let imageContent: OpenAI.Chat.ChatCompletionContentPartImage;

      if (base64Data) {
        // Client sent base64 directly — use it as a data URL
        const mimeType = contentType || "image/jpeg";
        imageContent = {
          type: "image_url",
          image_url: { url: `data:${mimeType};base64,${base64Data}`, detail: "low" },
        };
      } else {
        // Legacy: fetch from URL and convert to base64
        try {
          const baseUrl = `http://127.0.0.1:${process.env.PORT || 8080}`;
          const fullUrl = (photoUrl!).startsWith("http") ? photoUrl! : `${baseUrl}${photoUrl}`;
          const imgResponse = await fetch(fullUrl);
          if (imgResponse.ok) {
            const buffer = await imgResponse.arrayBuffer();
            const ct = imgResponse.headers.get("content-type") || "image/jpeg";
            const b64 = Buffer.from(buffer).toString("base64");
            imageContent = { type: "image_url", image_url: { url: `data:${ct};base64,${b64}`, detail: "low" } };
          } else {
            throw new Error(`Failed to fetch image: ${imgResponse.status}`);
          }
        } catch {
          imageContent = { type: "image_url", image_url: { url: photoUrl!, detail: "low" } };
        }
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              imageContent,
              { type: "text", text: "Please analyze this skin photo and provide a detailed skin assessment with product recommendations." },
            ],
          },
        ],
        max_tokens: 600,
      });
      aiResponse = completion.choices[0]?.message?.content ?? null;
    } catch (err) {
      req.log.warn({ err }, "OpenAI photo assessment error");
    }
  }

  const [assessment] = await db
    .insert(assessmentsTable)
    .values({
      userId: req.user.id,
      type: "photo",
      photoUrl: photoUrl ?? "base64-upload",
      aiResponse: aiResponse ?? "Photo received. Our skincare expert will review your skin and provide recommendations shortly.",
    })
    .returning();

  const products = await db.select().from(productsTable).limit(3);

  res.status(201).json({
    ...assessment,
    recommendedProducts: products.map((p) => ({
      ...p,
      price: String(p.price),
      averageRating: p.averageRating ? String(p.averageRating) : null,
    })),
  });
});

router.post("/chatbot/message", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = SendChatbotMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { message } = parsed.data;

  await db.insert(chatMessagesTable).values({
    userId: req.user.id,
    role: "user",
    content: message,
  });

  const history = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.userId, req.user.id))
    .orderBy(chatMessagesTable.createdAt)
    .limit(20);

  let reply = "";

  const apiKey = process.env.OPENAI_API_KEY;
  req.log.info({ hasKey: !!apiKey }, "[chatbot] OPENAI_API_KEY present");

  if (apiKey) {
    try {
      const openai = getOpenAI();
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: "system", content: SYSTEM_PROMPT },
        ...history.slice(0, -1).map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
        { role: "user", content: message },
      ];

      req.log.info({ model: "gpt-4o-mini", msgCount: messages.length }, "[chatbot] Calling OpenAI");
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages,
        max_tokens: 400,
      });

      reply = completion.choices[0]?.message?.content ?? "";
      req.log.info({ replyLen: reply.length }, "[chatbot] OpenAI responded OK");
    } catch (err: any) {
      req.log.error(
        { status: err?.status, code: err?.code, type: err?.type, message: err?.message },
        "[chatbot] OpenAI call FAILED",
      );
    }
  } else {
    req.log.warn("[chatbot] OPENAI_API_KEY is not set — skipping AI call");
  }

  if (!reply) {
    reply = "I'm having trouble connecting right now. Please try again in a moment.";
  }

  await db.insert(chatMessagesTable).values({
    userId: req.user.id,
    role: "assistant",
    content: reply,
  });

  res.json(SendChatbotMessageResponse.parse({ reply }));
});

router.get("/chatbot/history", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.userId, req.user.id))
    .orderBy(chatMessagesTable.createdAt)
    .limit(50);

  res.json(GetChatHistoryResponse.parse(messages));
});

export default router;
