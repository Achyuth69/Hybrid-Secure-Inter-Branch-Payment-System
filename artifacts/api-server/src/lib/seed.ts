import bcrypt from "bcryptjs";
import { db, usersTable, transactionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";
import { encryptAES, signData } from "./crypto.js";
import { addBlock } from "./blockchain.js";
import { logger } from "./logger.js";

export async function seedDemoData(): Promise<void> {
  const existingTxns = await db.select().from(transactionsTable).limit(1);
  if (existingTxns.length > 0) return;

  logger.info("Seeding demo data...");

  const passwordHash = await bcrypt.hash("password123", 12);

  await db
    .insert(usersTable)
    .values([
      { username: "alice", email: "alice@securepay.bank", passwordHash, branch: "North Branch", balance: "15000.00" },
      { username: "bob", email: "bob@securepay.bank", passwordHash, branch: "South Branch", balance: "8500.00" },
      { username: "carol", email: "carol@securepay.bank", passwordHash, branch: "East Branch", balance: "22000.00" },
    ])
    .onConflictDoNothing();

  const allUsers = await db.select().from(usersTable);
  const alice = allUsers.find((u) => u.username === "alice")!;
  const bob = allUsers.find((u) => u.username === "bob")!;
  const carol = allUsers.find((u) => u.username === "carol")!;

  if (!alice || !bob || !carol) {
    logger.warn("Could not find demo users — skipping transaction seeding");
    return;
  }

  const txns = [
    { sender: alice, recipient: bob, amount: 500, note: "Monthly branch transfer" },
    { sender: carol, recipient: alice, amount: 1200, note: "Project funds" },
    { sender: bob, recipient: carol, amount: 250, note: "Equipment reimbursement" },
    { sender: alice, recipient: carol, amount: 6000, note: "Large inter-branch payment" },
  ];

  for (const txn of txns) {
    const transactionId = uuidv4();
    const timestamp = new Date().toISOString();
    const payload = JSON.stringify({
      transactionId,
      senderId: txn.sender.id,
      senderUsername: txn.sender.username,
      recipientId: txn.recipient.id,
      recipientUsername: txn.recipient.username,
      amount: txn.amount,
      note: txn.note,
      timestamp,
    });

    const { encrypted, key, iv } = encryptAES(payload);
    const signature = signData(payload);
    const fraudFlag = txn.amount > 5000;

    const block = await addBlock({
      type: "transaction",
      transactionId,
      senderId: txn.sender.id,
      senderUsername: txn.sender.username,
      recipientId: txn.recipient.id,
      recipientUsername: txn.recipient.username,
      amount: txn.amount,
      fraudFlag,
      timestamp,
    });

    await db.insert(transactionsTable).values({
      transactionId,
      senderId: txn.sender.id,
      recipientId: txn.recipient.id,
      amount: txn.amount.toFixed(2),
      note: txn.note,
      encryptedData: `${encrypted}:${key}:${iv}`,
      signature,
      signatureValid: true,
      fraudFlag,
      fraudReason: fraudFlag ? `High-value transaction: $${txn.amount.toFixed(2)} exceeds threshold of $5000` : null,
      status: "completed",
      blockIndex: block.index,
    });

    await db
      .update(usersTable)
      .set({ balance: sql`${usersTable.balance} - ${txn.amount}` })
      .where(eq(usersTable.id, txn.sender.id));
    await db
      .update(usersTable)
      .set({ balance: sql`${usersTable.balance} + ${txn.amount}` })
      .where(eq(usersTable.id, txn.recipient.id));
  }

  logger.info("Demo data seeded: 4 transactions");
}
