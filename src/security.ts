import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function createApiKey() {
  const secret = `mos_${randomBytes(32).toString("hex")}`;
  return {
    secret,
    prefix: secret.slice(0, 12),
    hash: createHash("sha256").update(secret).digest("hex")
  };
}

export function hashApiKey(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function verifyApiKey(secret: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashApiKey(secret), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function signWebhook(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  secret: string,
  payload: string,
  signature: string
): boolean {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const actual = Buffer.from(signWebhook(secret, payload), "hex");
  const supplied = Buffer.from(signature, "hex");
  return actual.length === supplied.length && timingSafeEqual(actual, supplied);
}
