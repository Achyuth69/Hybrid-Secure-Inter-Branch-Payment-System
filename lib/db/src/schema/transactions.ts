import { pgTable, serial, text, numeric, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const transactionsTable = pgTable("transactions", {
  id: serial("id").primaryKey(),
  transactionId: text("transaction_id").notNull().unique(),
  senderId: integer("sender_id").notNull(),
  recipientId: integer("recipient_id").notNull(),
  amount: numeric("amount", { precision: 18, scale: 2 }).notNull(),
  note: text("note"),
  encryptedData: text("encrypted_data"),
  signature: text("signature"),
  signatureValid: boolean("signature_valid").notNull().default(true),
  fraudFlag: boolean("fraud_flag").notNull().default(false),
  fraudReason: text("fraud_reason"),
  status: text("status").notNull().default("completed"),
  blockIndex: integer("block_index"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({ id: true, timestamp: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;
