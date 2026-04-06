import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const blockchainBlocksTable = pgTable("blockchain_blocks", {
  id: serial("id").primaryKey(),
  blockIndex: integer("block_index").notNull().unique(),
  blockTimestamp: text("block_timestamp").notNull(),
  data: jsonb("data").notNull(),
  previousHash: text("previous_hash").notNull(),
  hash: text("hash").notNull(),
  nonce: integer("nonce").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type BlockchainBlock = typeof blockchainBlocksTable.$inferSelect;
