import jwt from "jsonwebtoken";

const envSecret = process.env["SESSION_SECRET"];

if (!envSecret && process.env["NODE_ENV"] === "production") {
  throw new Error(
    "SESSION_SECRET environment variable is required in production.",
  );
}

const SECRET = envSecret ?? "hybrid-secure-payment-secret-dev-only";

export interface JwtPayload {
  userId: number;
  username: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, SECRET) as JwtPayload;
}
