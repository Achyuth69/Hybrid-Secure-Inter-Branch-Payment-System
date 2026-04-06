import crypto from "crypto";

let serverKeyPair: { publicKey: string; privateKey: string } | null = null;

export function getServerKeyPair() {
  if (!serverKeyPair) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "pkcs1", format: "pem" },
      privateKeyEncoding: { type: "pkcs1", format: "pem" },
    });
    serverKeyPair = { publicKey, privateKey };
  }
  return serverKeyPair;
}

export function getPublicKeyFingerprint(publicKey: string): string {
  const hash = crypto.createHash("sha256").update(publicKey).digest("hex");
  return hash.match(/.{2}/g)?.slice(0, 8).join(":") ?? hash.slice(0, 23);
}

export function encryptAES(data: string): { encrypted: string; key: string; iv: string } {
  const key = crypto.randomBytes(32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(data, "utf8", "hex");
  encrypted += cipher.final("hex");
  return {
    encrypted,
    key: key.toString("hex"),
    iv: iv.toString("hex"),
  };
}

export function decryptAES(encrypted: string, keyHex: string, ivHex: string): string {
  const key = Buffer.from(keyHex, "hex");
  const iv = Buffer.from(ivHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export function signData(data: string): string {
  const { privateKey } = getServerKeyPair();
  const sign = crypto.createSign("SHA256");
  sign.update(data);
  sign.end();
  return sign.sign(privateKey, "hex");
}

export function verifySignature(data: string, signature: string): boolean {
  try {
    const { publicKey } = getServerKeyPair();
    const verify = crypto.createVerify("SHA256");
    verify.update(data);
    verify.end();
    return verify.verify(publicKey, signature, "hex");
  } catch {
    return false;
  }
}

export function hashData(data: string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

export function generateNonce(): string {
  return crypto.randomBytes(16).toString("hex");
}
