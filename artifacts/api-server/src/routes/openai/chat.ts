import { Router, type Request, type Response } from "express";
import OpenAI from "openai";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { authMiddleware } from "../../middlewares/authMiddleware.js";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SKINCARE_SYSTEM_PROMPT = `You are Lola, a friendly and knowledgeable AI skincare assistant for Lola Natural Skincare. You specialize in:

- Skincare routines tailored to different skin types (dry, oily, combination, sensitive, normal)
- Natural and organic skincare ingredients and their benefits
- Product recommendations from Lola Natural Skincare's range
- Skincare concerns like acne, hyperpigmentation, aging, dryness, and sensitivity
- Morning and evening skincare routines
- Sun protection and SPF advice
- Diet and lifestyle tips that support healthy skin
- Ingredient pairing (what works together, what to avoid)

Always be warm, encouraging, and supportive. Give practical, actionable advice. If someone describes a serious skin condition (rash, severe inflammation, suspected allergic reaction), always recommend they see a dermatologist in addition to your advice.

Keep responses concise but thorough. Use simple language and avoid overly technical jargon unless the user asks for it.`;

router.use(authMiddleware);

// List conversations for the current user
router.get("/openai/conversations", async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  const convos = await db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(asc(conversations.createdAt));
  res.json(convos);
});

// Create a new conversation
router.post("/openai/conversations", async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  const title = req.body?.title || "Skincare Chat";
  const [convo] = await db
    .insert(conversations)
    .values({ title, userId })
    .returning();
  res.status(201).json(convo);
});

// Get conversation with messages
router.get("/openai/conversations/:id", async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  const id = parseInt(req.params.id);
  const [convo] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id));
  if (!convo || convo.userId !== userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));
  res.json({ ...convo, messages: msgs });
});

// Delete a conversation
router.delete("/openai/conversations/:id", async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  const id = parseInt(req.params.id);
  const [convo] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id));
  if (!convo || convo.userId !== userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  await db.delete(conversations).where(eq(conversations.id, id));
  res.status(204).end();
});

// Send a message and stream response
router.post("/openai/conversations/:id/messages", async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  const id = parseInt(req.params.id);
  const content = req.body?.content as string;

  if (!content?.trim()) {
    res.status(400).json({ error: "Message content is required" });
    return;
  }

  const [convo] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id));

  if (!convo || convo.userId !== userId) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  // Save user message
  await db.insert(messages).values({
    conversationId: id,
    role: "user",
    content: content.trim(),
  });

  // Load full history
  const history = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  const chatMessages = history.map((m) => ({
    role: m.role as "user" | "assistant" | "system",
    content: m.content,
  }));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 1024,
      messages: [
        { role: "system", content: SKINCARE_SYSTEM_PROMPT },
        ...chatMessages,
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullResponse += delta;
        res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
      }
    }

    // Save assistant reply
    await db.insert(messages).values({
      conversationId: id,
      role: "assistant",
      content: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  } catch (err: any) {
    res.write(`data: ${JSON.stringify({ error: err.message || "AI error" })}\n\n`);
  }

  res.end();
});

export default router;
