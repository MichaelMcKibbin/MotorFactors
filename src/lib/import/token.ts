import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { ExistingProduct } from "./types";

const payloadSchema = z.object({
  userId: z.string(),
  fileHash: z.string(),
  stateHash: z.string(),
  expires: z.number(),
});

export function hashFile(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function hashState(records: ExistingProduct[]): string {
  const canonical = [...records].sort((a, b) => a.partNumber.localeCompare(b.partNumber))
    .map((r) => [r.partNumber, r.id, r.description, r.listPriceCents, r.stockQuantity, r.updatedAt]);
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

export function createPreviewToken(
  userId: string,
  fileHash: string,
  stateHash: string,
  secret: string,
  now = Date.now(),
): string {
  const payload = Buffer.from(JSON.stringify({ userId, fileHash, stateHash, expires: now + 15 * 60_000 })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyPreviewToken(token: string, userId: string, fileHash: string, secret: string, now = Date.now()) {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const parsed = payloadSchema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
    if (!parsed.success || parsed.data.userId !== userId || parsed.data.fileHash !== fileHash || parsed.data.expires <= now) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
