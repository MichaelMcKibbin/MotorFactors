import "server-only";
import { inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { parts, users } from "@/db/schema";
import { parseProductCsv } from "./csv";
import { createPreview } from "./preview";
import { createPreviewToken, hashFile, hashState, verifyPreviewToken } from "./token";
import type { ExistingProduct, ImportRecord } from "./types";

type Database = Pick<typeof db, "select">;

function importSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET must be configured for CSV import.");
  return secret;
}

async function findExisting(database: Database, records: ImportRecord[]): Promise<ExistingProduct[]> {
  const numbers = records.filter((r) => r.product && r.errors.length === 0)
    .map((r) => r.partNumber);
  if (!numbers.length) return [];
  const found = await database.select({
    id: parts.id,
    partNumber: parts.partNumber,
    description: parts.description,
    listPriceCents: parts.listPriceCents,
    stockQuantity: parts.stockQuantity,
    updatedAt: parts.updatedAt,
  }).from(parts).where(inArray(parts.partNumber, numbers));
  return found.map((record) => ({ ...record, updatedAt: record.updatedAt.toISOString() }));
}

export async function previewImport(userId: string, filename: string, bytes: Uint8Array) {
  const parsed = parseProductCsv(filename, bytes);
  if (parsed.errors.length) return { errors: parsed.errors };
  const existing = await findExisting(db, parsed.records);
  const preview = createPreview(filename, parsed.records, parsed.warnings, existing);
  const token = preview.summary.new + preview.summary.updated > 0
    ? createPreviewToken(userId, hashFile(bytes), hashState(existing), importSecret())
    : null;
  return { preview, token };
}

class StalePreviewError extends Error {}
class StaffAccessError extends Error {}

export async function confirmImport(userId: string, filename: string, bytes: Uint8Array, token: string) {
  const claims = verifyPreviewToken(token, userId, hashFile(bytes), importSecret());
  if (!claims) return { error: "The preview is invalid, expired or does not match this file. Please preview again." };
  const parsed = parseProductCsv(filename, bytes);
  if (parsed.errors.length) return { error: "The file is no longer valid. Please preview again." };

  try {
    const result = await db.transaction(async (tx) => {
      const [staff] = await tx.select({ id: users.id }).from(users)
        .where(sql`${users.id} = ${userId} AND ${users.role} = 'STAFF' AND ${users.customerAccountId} IS NULL`)
        .for("share");
      if (!staff) throw new StaffAccessError();

      // Block concurrent catalogue writers, including inserts for previously absent part numbers.
      await tx.execute(sql`LOCK TABLE parts IN SHARE ROW EXCLUSIVE MODE`);
      const existing = await findExisting(tx, parsed.records);
      if (hashState(existing) !== claims.stateHash) throw new StalePreviewError();
      const preview = createPreview(filename, parsed.records, parsed.warnings, existing);
      const changes = preview.records.flatMap((record) =>
        (record.status === "NEW" || record.status === "UPDATED") && record.product
          ? [record.product]
          : [],
      );
      if (!changes.length) throw new StalePreviewError();
      const now = new Date();
      for (let i = 0; i < changes.length; i += 500) {
        await tx.insert(parts).values(changes.slice(i, i + 500).map((product) => ({
          ...product,
          updatedAt: now,
        }))).onConflictDoUpdate({
          target: parts.partNumber,
          set: {
            description: sql`excluded.description`,
            listPriceCents: sql`excluded.list_price_cents`,
            stockQuantity: sql`excluded.stock_quantity`,
            updatedAt: now,
          },
        });
      }
      return preview.summary;
    });
    return { result };
  } catch (error) {
    if (error instanceof StalePreviewError) return { error: "The product catalogue has changed since this preview was generated. Please preview the file again." };
    if (error instanceof StaffAccessError) return { error: "Staff access is required. No product changes have been saved." };
    console.error("CSV import transaction failed.", error instanceof Error ? error.name : "Unknown error");
    return { error: "The import could not be completed. No product changes have been saved." };
  }
}
