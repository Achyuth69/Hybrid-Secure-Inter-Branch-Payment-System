const HIGH_VALUE_THRESHOLD = 5000;
const VELOCITY_THRESHOLD = 3;
const VELOCITY_WINDOW_MS = 60 * 1000;

const recentTransactions: Map<number, number[]> = new Map();

export interface FraudCheckResult {
  flagged: boolean;
  reason?: string;
}

export function checkFraud(senderId: number, amount: number): FraudCheckResult {
  const now = Date.now();

  if (amount > HIGH_VALUE_THRESHOLD) {
    return { flagged: true, reason: `High-value transaction: $${amount.toFixed(2)} exceeds threshold of $${HIGH_VALUE_THRESHOLD}` };
  }

  if (amount <= 0) {
    return { flagged: true, reason: "Invalid transaction amount: must be positive" };
  }

  const timestamps = recentTransactions.get(senderId) ?? [];
  const recent = timestamps.filter((t) => now - t < VELOCITY_WINDOW_MS);

  if (recent.length >= VELOCITY_THRESHOLD) {
    return { flagged: true, reason: `Velocity check: ${recent.length + 1} transactions in 60 seconds — possible automated fraud` };
  }

  recent.push(now);
  recentTransactions.set(senderId, recent);

  return { flagged: false };
}

export function roundAmount(value: number): string {
  return value.toFixed(2);
}
