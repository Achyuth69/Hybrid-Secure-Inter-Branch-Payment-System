import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { db, usersTable, transactionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { encryptAES, signData } from "../lib/crypto.js";
import { checkFraud } from "../lib/fraud.js";
import { addBlock } from "../lib/blockchain.js";

const router = Router();

router.post("/send-money", requireAuth, async (req, res) => {
  const { recipientId, amount, note } = req.body as {
    recipientId: number;
    amount: number;
    note?: string;
  };

  if (!recipientId || !amount || amount <= 0) {
    res.status(400).json({ error: "Bad Request", detail: "recipientId and positive amount are required" });
    return;
  }

  if (recipientId === req.user!.userId) {
    res.status(400).json({ error: "Bad Request", detail: "Cannot send money to yourself" });
    return;
  }

  const [sender] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
  const [recipient] = await db.select().from(usersTable).where(eq(usersTable.id, recipientId)).limit(1);

  if (!sender || !recipient) {
    res.status(400).json({ error: "Bad Request", detail: "Sender or recipient not found" });
    return;
  }

  const senderBalance = parseFloat(sender.balance);
  if (senderBalance < amount) {
    res.status(400).json({ error: "Bad Request", detail: `Insufficient funds. Balance: $${senderBalance.toFixed(2)}` });
    return;
  }

  const fraud = checkFraud(req.user!.userId, amount);

  const transactionId = uuidv4();
  const timestamp = new Date().toISOString();

  const transactionPayload = JSON.stringify({
    transactionId,
    senderId: sender.id,
    senderUsername: sender.username,
    recipientId: recipient.id,
    recipientUsername: recipient.username,
    amount,
    note,
    timestamp,
  });

  const { encrypted, key, iv } = encryptAES(transactionPayload);
  const encryptedData = `${encrypted}:${key}:${iv}`;
  const signature = signData(transactionPayload);

  const block = await addBlock({
    type: "transaction",
    transactionId,
    senderId: sender.id,
    senderUsername: sender.username,
    recipientId: recipient.id,
    recipientUsername: recipient.username,
    amount,
    fraudFlag: fraud.flagged,
    timestamp,
  });

  await db
    .update(usersTable)
    .set({ balance: sql`${usersTable.balance} - ${amount}` })
    .where(eq(usersTable.id, sender.id));

  await db
    .update(usersTable)
    .set({ balance: sql`${usersTable.balance} + ${amount}` })
    .where(eq(usersTable.id, recipient.id));

  await db.insert(transactionsTable).values({
    transactionId,
    senderId: sender.id,
    recipientId: recipient.id,
    amount: amount.toFixed(2),
    note,
    encryptedData,
    signature,
    signatureValid: true,
    fraudFlag: fraud.flagged,
    fraudReason: fraud.reason,
    status: "completed",
    blockIndex: block.index,
  });

  res.json({
    transactionId,
    status: "completed",
    amount,
    encryptedData: encrypted.slice(0, 64) + "...",
    signature: signature.slice(0, 64) + "...",
    blockIndex: block.index,
    fraudWarning: fraud.flagged,
    fraudReason: fraud.reason,
    timestamp,
  });
});

export default router;
