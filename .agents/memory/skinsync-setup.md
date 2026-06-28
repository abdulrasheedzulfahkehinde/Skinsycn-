---
name: SkinSync Setup Quirks
description: Key issues fixed when migrating SkinSync to a new Replit account — DB schema mismatches and missing data.
---

## conversations.userId must be text (not integer)
Replit auth user IDs are string-format numerics (e.g. "61139736"). The conversations table originally used `integer` for `user_id`, which breaks all chat features. Always keep it as `text`.
**Why:** users.id is varchar, conversations.userId was integer — type mismatch causes insert failures and broken equality checks.
**How to apply:** If conversations table is ever re-created, use `text("user_id")` in Drizzle schema.

## Challenges DB must be seeded
The challenges table starts empty. 4 challenges seeded (3-day, 7-day, 14-day, 30-day) with day content. The challenges route auto-generates missing days via OpenAI if OPENAI_API_KEY is set.

## Local image upload fallback
Object storage requires PUBLIC_OBJECT_SEARCH_PATHS and PRIVATE_OBJECT_DIR env vars. When not set, /api/storage/upload-image falls back to local disk at artifacts/api-server/uploads/, served at /api/uploads/*.

## Admin auth
Admin hardcoded to zulfaholamide@gmail.com in auth.ts upsertUser — no password/payment required.

## dayNumber bug (fixed)
In userChallenges.ts complete-day route, dayNumber must come from parsed.data.dayNumber (request body), NOT req.params.dayNumber (which doesn't exist on that route).
