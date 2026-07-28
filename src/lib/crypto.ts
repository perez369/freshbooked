import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const PREFIX = "v1:";

function encryptionKey(): Buffer {
  const raw = process.env.SQUARE_TOKEN_ENCRYPTION_KEY || process.env.SESSION_SECRET;
  if (!raw || raw.length < 16) {
    throw new Error("SQUARE_TOKEN_ENCRYPTION_KEY or SESSION_SECRET must be set (min 16 chars).");
  }
  return createHash("sha256").update(raw).digest();
}

/** Encrypt a UTF-8 string with AES-256-GCM. Returns `v1:` + base64(iv|tag|ciphertext). */
export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptSecret(payload: string): string {
  if (!payload.startsWith(PREFIX)) {
    throw new Error("Unsupported ciphertext format.");
  }
  const buf = Buffer.from(payload.slice(PREFIX.length), "base64");
  if (buf.length < 28) throw new Error("Invalid ciphertext.");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
