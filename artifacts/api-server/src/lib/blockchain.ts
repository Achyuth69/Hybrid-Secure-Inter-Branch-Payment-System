import { hashData } from "./crypto.js";
import { db, blockchainBlocksTable } from "@workspace/db";
import { eq, desc, asc } from "drizzle-orm";
import { logger } from "./logger.js";

export interface BlockData {
  type: string;
  transactionId?: string;
  [key: string]: unknown;
}

export interface Block {
  index: number;
  timestamp: string;
  data: BlockData;
  previousHash: string;
  hash: string;
  nonce: number;
}

function stableStringify(obj: unknown): string {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
    return JSON.stringify(obj);
  }
  const sorted = Object.keys(obj as Record<string, unknown>)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify((obj as Record<string, unknown>)[key])}`)
    .join(",");
  return `{${sorted}}`;
}

function calculateHash(index: number, timestamp: string, data: BlockData, previousHash: string, nonce: number): string {
  return hashData(`${index}${timestamp}${stableStringify(data)}${previousHash}${nonce}`);
}

async function getLatestBlock(): Promise<Block | null> {
  const blocks = await db
    .select()
    .from(blockchainBlocksTable)
    .orderBy(desc(blockchainBlocksTable.blockIndex))
    .limit(1);

  if (blocks.length === 0) return null;

  const b = blocks[0];
  return {
    index: b.blockIndex,
    timestamp: b.blockTimestamp,
    data: b.data as BlockData,
    previousHash: b.previousHash,
    hash: b.hash,
    nonce: b.nonce,
  };
}

export async function addBlock(data: BlockData): Promise<Block> {
  const latest = await getLatestBlock();
  const previousHash = latest ? latest.hash : "0".repeat(64);
  const index = latest ? latest.index + 1 : 0;
  const timestamp = new Date().toISOString();

  let nonce = 0;
  let hash = calculateHash(index, timestamp, data, previousHash, nonce);
  while (!hash.startsWith("0")) {
    nonce++;
    hash = calculateHash(index, timestamp, data, previousHash, nonce);
    if (nonce > 10000) break;
  }

  const block: Block = { index, timestamp, data, previousHash, hash, nonce };

  await db.insert(blockchainBlocksTable).values({
    blockIndex: index,
    blockTimestamp: timestamp,
    data: data as Record<string, unknown>,
    previousHash,
    hash,
    nonce,
  });

  return block;
}

export async function getBlocks(limit = 50): Promise<Block[]> {
  const rows = await db
    .select()
    .from(blockchainBlocksTable)
    .orderBy(desc(blockchainBlocksTable.blockIndex))
    .limit(limit);

  return rows.map((b) => ({
    index: b.blockIndex,
    timestamp: b.blockTimestamp,
    data: b.data as BlockData,
    previousHash: b.previousHash,
    hash: b.hash,
    nonce: b.nonce,
  }));
}

export async function validateChain(): Promise<{ isValid: boolean; invalidBlocks: number[]; blocksChecked: number }> {
  const rows = await db
    .select()
    .from(blockchainBlocksTable)
    .orderBy(asc(blockchainBlocksTable.blockIndex));

  const invalidBlocks: number[] = [];

  for (let i = 0; i < rows.length; i++) {
    const b = rows[i];
    const expectedHash = calculateHash(b.blockIndex, b.blockTimestamp, b.data as BlockData, b.previousHash, b.nonce);
    if (b.hash !== expectedHash) {
      invalidBlocks.push(b.blockIndex);
      logger.warn({ blockIndex: b.blockIndex }, "Invalid block hash detected");
    }
    if (i > 0 && b.previousHash !== rows[i - 1].hash) {
      if (!invalidBlocks.includes(b.blockIndex)) {
        invalidBlocks.push(b.blockIndex);
      }
    }
  }

  return {
    isValid: invalidBlocks.length === 0,
    invalidBlocks,
    blocksChecked: rows.length,
  };
}

export async function initGenesisBlock(): Promise<void> {
  const latest = await getLatestBlock();
  if (latest === null) {
    await addBlock({
      type: "genesis",
      message: "Genesis block — Hybrid Secure Inter-Branch Payment System",
      timestamp: new Date().toISOString(),
    });
    logger.info("Genesis block created");
  }
}
