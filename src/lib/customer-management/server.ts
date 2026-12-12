import "server-only";
import { and, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { getCurrentUser, requireStaff } from "@/lib/auth/server";
import { escapeSearchPattern, MAX_PAGE, PAGE_SIZE } from "@/lib/search/validation";
import { updatePriceLevelSchema, validateCustomerSearch } from "./validation";

export async function listCustomers(input: Record<string, string | string[] | undefined>) {
  await requireStaff();
  const parsed = validateCustomerSearch(input);
  if (!parsed.success) return { error: "Invalid search or filter. Please check your selection." } as const;
  const { q, level } = parsed.data;
  const condition = and(
    q ? sql`${customers.businessName} ILIKE ${`%${escapeSearchPattern(q)}%`} ESCAPE ${"\\"}` : undefined,
    level === "ALL" ? undefined : eq(customers.priceLevel, level),
  );
  const [totalResult] = await db.select({ total: count() }).from(customers).where(condition);
  const total = totalResult.total;
  const pages = Math.ceil(total / PAGE_SIZE);
  const page = Math.min(parsed.data.page, Math.max(1, Math.min(pages, MAX_PAGE)));
  const rows = await db.select({
    id: customers.id,
    businessName: customers.businessName,
    priceLevel: customers.priceLevel,
    updatedAt: customers.updatedAt,
  }).from(customers).where(condition)
    .orderBy(customers.businessName, customers.id)
    .limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  return { results: { q, level, page, pages, total, customers: rows } } as const;
}

export async function changeCustomerPriceLevel(input: unknown) {
  const staff = await getCurrentUser();
  if (!staff || staff.role !== "STAFF") return { status: "forbidden" } as const;
  const parsed = updatePriceLevelSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid" } as const;
  const { customerId, expectedLevel, newLevel } = parsed.data;
  const [current] = await db.select({
    id: customers.id,
    businessName: customers.businessName,
    priceLevel: customers.priceLevel,
  }).from(customers).where(eq(customers.id, customerId)).limit(1);
  if (!current) return { status: "not_found" } as const;
  if (current.priceLevel !== expectedLevel) return { status: "stale" } as const;
  if (current.priceLevel === newLevel) return { status: "unchanged" } as const;

  const [updated] = await db.update(customers).set({
    priceLevel: newLevel,
    updatedAt: sql`now()`,
  }).where(and(eq(customers.id, customerId), eq(customers.priceLevel, expectedLevel)))
    .returning({ businessName: customers.businessName });
  if (!updated) return { status: "stale" } as const;
  return { status: "updated", businessName: updated.businessName, previousLevel: expectedLevel, newLevel } as const;
}
