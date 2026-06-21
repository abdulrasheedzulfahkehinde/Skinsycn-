import { pgTable, serial, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const storeLocationsTable = pgTable("store_locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  phone: text("phone"),
  latitude: numeric("latitude", { precision: 10, scale: 7 }),
  longitude: numeric("longitude", { precision: 10, scale: 7 }),
  openingHours: text("opening_hours"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStoreLocationSchema = createInsertSchema(storeLocationsTable).omit({ id: true, createdAt: true });
export type InsertStoreLocation = z.infer<typeof insertStoreLocationSchema>;
export type StoreLocation = typeof storeLocationsTable.$inferSelect;
