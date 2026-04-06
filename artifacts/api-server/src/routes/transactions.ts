import { Router } from "express";
import { db, usersTable, transactionsTable } from "@workspace/db";
import { eq, or, desc, sum, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/transactions", requireAuth, async (req, res) => {
  const limit = Math.min(parseInt(String(req.query["limit"] ?? "20")), 100);
  const userId = req.user!.userId;

  const rows = await db
    .select({
      id: transactionsTable.id,
      transactionId: transactionsTable.transactionId,
      senderId: transactionsTable.senderId,
      recipientId: transactionsTable.recipientId,
      amount: transactionsTable.amount,
      note: transactionsTable.note,
      encryptedData: transactionsTable.encryptedData,
      signature: transactionsTable.signature,
      signatureValid: transactionsTable.signatureValid,
      fraudFlag: transactionsTable.fraudFlag,
      fraudReason: transactionsTable.fraudReason,
      status: transactionsTable.status,
      blockIndex: transactionsTable.blockIndex,
      timestamp: transactionsTable.timestamp,
    })
    .from(transactionsTable)
    .where(or(eq(transactionsTable.senderId, userId), eq(transactionsTable.recipientId, userId)))
    .orderBy(desc(transactionsTable.timestamp))
    .limit(limit);

  const userIds = [...new Set(rows.flatMap((r) => [r.senderId, r.recipientId]))];
  const users =
    userIds.length > 0
      ? await db.select({ id: usersTable.id, username: usersTable.username }).from(usersTable)
      : [];

  const userMap = new Map(users.map((u) => [u.id, u.username]));

  const result = rows.map((r) => ({
    ...r,
    amount: parseFloat(r.amount),
    senderName: userMap.get(r.senderId) ?? `User ${r.senderId}`,
    recipientName: userMap.get(r.recipientId) ?? `User ${r.recipientId}`,
    encryptedData: r.encryptedData ? r.encryptedData.split(":")[0].slice(0, 64) + "..." : null,
    signature: r.signature ? r.signature.slice(0, 64) + "..." : null,
    timestamp: r.timestamp.toISOString(),
  }));

  res.json(result);
});

router.get("/transactions/summary", requireAuth, async (req, res) => {
  const userId = req.user!.userId;

  const [sentStats] = await db
    .select({
      total: sum(transactionsTable.amount),
      cnt: count(),
    })
    .from(transactionsTable)
    .where(eq(transactionsTable.senderId, userId));

  const [receivedStats] = await db
    .select({ total: sum(transactionsTable.amount) })
    .from(transactionsTable)
    .where(eq(transactionsTable.recipientId, userId));

  const [fraudStats] = await db
    .select({ cnt: count() })
    .from(transactionsTable)
    .where(
      sql`(${transactionsTable.senderId} = ${userId} OR ${transactionsTable.recipientId} = ${userId}) AND ${transactionsTable.fraudFlag} = true`
    );

  const [user] = await db.select({ balance: usersTable.balance }).from(usersTable).where(eq(usersTable.id, userId));

  const recentRows = await db
    .select()
    .from(transactionsTable)
    .where(or(eq(transactionsTable.senderId, userId), eq(transactionsTable.recipientId, userId)))
    .orderBy(desc(transactionsTable.timestamp))
    .limit(5);

  const userIds = [...new Set(recentRows.flatMap((r) => [r.senderId, r.recipientId]))];
  const users =
    userIds.length > 0
      ? await db.select({ id: usersTable.id, username: usersTable.username }).from(usersTable)
      : [];
  const userMap = new Map(users.map((u) => [u.id, u.username]));

  res.json({
    totalSent: parseFloat(String(sentStats.total ?? "0")),
    totalReceived: parseFloat(String(receivedStats.total ?? "0")),
    transactionCount: Number(sentStats.cnt),
    flaggedCount: Number(fraudStats.cnt),
    balance: parseFloat(String(user?.balance ?? "0")),
    recentActivity: recentRows.map((r) => ({
      ...r,
      amount: parseFloat(r.amount),
      senderName: userMap.get(r.senderId) ?? `User ${r.senderId}`,
      recipientName: userMap.get(r.recipientId) ?? `User ${r.recipientId}`,
      encryptedData: r.encryptedData ? r.encryptedData.split(":")[0].slice(0, 64) + "..." : null,
      signature: r.signature ? r.signature.slice(0, 64) + "..." : null,
      timestamp: r.timestamp.toISOString(),
    })),
  });
});

export default router;
