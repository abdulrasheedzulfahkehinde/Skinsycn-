import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const paymentTransactionsTable = pgTable("payment_transactions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  reference: text("reference").notNull().unique(),
  status: text("status").notNull().default("pending"),
  amount: text("amount"),
  gateway: text("gateway").notNull().default("paystack"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type PaymentTransaction = typeof paymentTransactionsTable.$inferSelect;
