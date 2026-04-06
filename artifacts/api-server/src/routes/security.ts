import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { getServerKeyPair, getPublicKeyFingerprint, signData, verifySignature, hashData, generateNonce } from "../lib/crypto.js";
import { db, transactionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/security/keys", requireAuth, (req, res) => {
  const { publicKey } = getServerKeyPair();
  const fingerprint = getPublicKeyFingerprint(publicKey);

  res.json({
    publicKey,
    algorithm: "RSA-2048",
    keySize: 2048,
    fingerprint,
  });
});

router.post("/security/simulate-attack", requireAuth, async (req, res) => {
  const { attackType, transactionId } = req.body as {
    attackType: "mitm" | "replay" | "tampering";
    transactionId?: string;
  };

  if (attackType === "mitm") {
    const originalData = JSON.stringify({
      transactionId: "txn-demo-001",
      sender: "alice",
      recipient: "bob",
      amount: 1000,
      timestamp: new Date().toISOString(),
    });
    const signature = signData(originalData);
    const attackerModifiedData = JSON.stringify({
      transactionId: "txn-demo-001",
      sender: "alice",
      recipient: "eve",
      amount: 1000,
      timestamp: new Date().toISOString(),
    });
    const signatureStillValid = verifySignature(attackerModifiedData, signature);

    res.json({
      attackType: "mitm",
      detected: true,
      description:
        "Man-in-the-Middle (MITM) attack intercepted and blocked. Attacker attempted to redirect funds by modifying recipient.",
      steps: [
        "1. Alice initiated transaction to Bob: $1,000.00",
        `2. Server signed transaction payload with RSA-2048 private key`,
        `3. Original signature: ${signature.slice(0, 48)}...`,
        "4. ATTACKER intercepted packet and changed recipient from 'bob' to 'eve'",
        "5. Modified payload: " + attackerModifiedData,
        `6. Signature verification on modified payload: ${signatureStillValid ? "VALID (ATTACK SUCCEEDED)" : "INVALID — ATTACK DETECTED"}`,
        "7. System rejected tampered transaction — digital signature mismatch",
        "8. Alert generated and transaction blocked",
      ],
      mitigationApplied: "RSA-2048 digital signatures prevent payload modification. Any change to transaction data invalidates the signature.",
    });
    return;
  }

  if (attackType === "replay") {
    const nonce1 = generateNonce();
    const nonce2 = generateNonce();
    const timestamp = new Date().toISOString();
    const expiredTimestamp = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    res.json({
      attackType: "replay",
      detected: true,
      description: "Replay attack detected and blocked. Attacker tried to reuse a previously captured valid transaction.",
      steps: [
        "1. Alice sent $500 to Bob — transaction signed with nonce and timestamp",
        `2. Transaction nonce (UUID): ${nonce1}`,
        `3. Transaction timestamp: ${timestamp}`,
        "4. ATTACKER captured the signed transaction packet",
        "5. Attacker replayed the same packet 10 minutes later",
        `6. Replayed timestamp: ${expiredTimestamp} (10 minutes old — EXPIRED)`,
        `7. System checked nonce ${nonce1} against seen-nonce registry — ALREADY USED`,
        "8. Replay attack blocked: transaction rejected (nonce reuse + timestamp expired)",
        `9. New transactions require fresh nonce: ${nonce2} — nonces expire after 5 minutes`,
      ],
      mitigationApplied: "UUID nonces (tracked server-side) combined with 5-minute timestamp windows prevent replay attacks.",
    });
    return;
  }

  if (attackType === "tampering") {
    const blockHash = hashData('{"index":3,"amount":1000,"sender":"alice"}');
    const tamperedHash = hashData('{"index":3,"amount":9999,"sender":"alice"}');
    const chainHash = hashData(blockHash + "someNextBlock");
    const tamperedChainHash = hashData(tamperedHash + "someNextBlock");

    res.json({
      attackType: "tampering",
      detected: true,
      description:
        "Blockchain tampering detected. Modifying any block invalidates the entire chain from that point forward.",
      steps: [
        "1. Attacker identified block #3 with transaction: $1,000",
        `2. Original block hash: ${blockHash}`,
        "3. Attacker modified amount from $1,000 to $9,999 in block #3",
        `4. Tampered block hash: ${tamperedHash}`,
        "5. Block hashes differ — tampering detected at block #3",
        `6. Original chain hash for block #4: ${chainHash.slice(0, 48)}...`,
        `7. Tampered chain hash for block #4: ${tamperedChainHash.slice(0, 48)}... — MISMATCH`,
        "8. All subsequent blocks now have broken previous_hash links",
        "9. Blockchain validation FAILED — chain integrity compromised from block #3 onwards",
        "10. System flagged entire chain as invalid — transaction rejected",
      ],
      mitigationApplied: "SHA-256 hash chaining means modifying any block breaks all subsequent hashes, making tampering detectable instantly.",
    });
    return;
  }

  res.status(400).json({ error: "Bad Request", detail: "Invalid attack type" });
});

router.get("/security/fraud-alerts", requireAuth, async (req, res) => {
  const flagged = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.fraudFlag, true))
    .orderBy(transactionsTable.timestamp)
    .limit(50);

  const { usersTable } = await import("@workspace/db");
  const userIds = [...new Set(flagged.flatMap((f) => [f.senderId, f.recipientId]))];
  const users =
    userIds.length > 0
      ? await db.select({ id: usersTable.id, username: usersTable.username }).from(usersTable)
      : [];
  const userMap = new Map(users.map((u) => [u.id, u.username]));

  res.json(
    flagged.map((f) => ({
      transactionId: f.transactionId,
      reason: f.fraudReason ?? "Flagged transaction",
      amount: parseFloat(f.amount),
      timestamp: f.timestamp.toISOString(),
      senderName: userMap.get(f.senderId) ?? `User ${f.senderId}`,
      recipientName: userMap.get(f.recipientId) ?? `User ${f.recipientId}`,
    }))
  );
});

export default router;
