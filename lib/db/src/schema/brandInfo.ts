import { pgTable, serial, text, json, timestamp } from "drizzle-orm/pg-core";

export const brandInfoTable = pgTable("brand_info", {
  id: serial("id").primaryKey(),
  founderStory: text("founder_story"),
  socialHandles: json("social_handles").$type<Record<string, string>>().default({}),
  storeAddress: text("store_address"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type BrandInfo = typeof brandInfoTable.$inferSelect;
