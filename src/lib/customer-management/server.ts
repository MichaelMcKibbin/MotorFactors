import "server-only";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { customerPriceLevelHistory, customers, users } from "@/db/schema";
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
    version: customers.version,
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
  const { customerId, expectedVersion, newLevel } = parsed.data;
  return db.transaction(async (tx) => {
    const [currentStaff] = await tx.select({ id: users.id }).from(users)
      .where(and(eq(users.id, staff.id), eq(users.role, "STAFF"), sql`${users.customerAccountId} IS NULL`))
      .for("share");
    if (!currentStaff) return { status: "forbidden" } as const;
    const [current] = await tx.select({
      businessName: customers.businessName,
      priceLevel: customers.priceLevel,
      version: customers.version,
    }).from(customers).where(eq(customers.id, customerId)).for("update");
    if (!current) return { status: "not_found" } as const;
    if (current.version !== expectedVersion) return { status: "stale" } as const;
    if (current.priceLevel === newLevel) return { status: "unchanged" } as const;

    const [updated] = await tx.update(customers).set({
      priceLevel: newLevel,
      version: sql`${customers.version} + 1`,
      updatedAt: sql`now()`,
    }).where(and(eq(customers.id, customerId), eq(customers.version, expectedVersion)))
      .returning({ businessName: customers.businessName, version: customers.version });
    if (!updated) return { status: "stale" } as const;
    await tx.insert(customerPriceLevelHistory).values({
      customerId,
      previousLevel: current.priceLevel,
      newLevel,
      changedByUserId: staff.id,
      customerVersion: updated.version,
    });
    return { status: "updated", businessName: updated.businessName, previousLevel: current.priceLevel, newLevel } as const;
  });
}

export async function listPriceLevelHistory() {
  await requireStaff();
  return db.select({
    id: customerPriceLevelHistory.id,
    businessName: customers.businessName,
    previousLevel: customerPriceLevelHistory.previousLevel,
    newLevel: customerPriceLevelHistory.newLevel,
    staffName: users.displayName,
    changedAt: customerPriceLevelHistory.changedAt,
  }).from(customerPriceLevelHistory)
    .innerJoin(customers, eq(customerPriceLevelHistory.customerId, customers.id))
    .innerJoin(users, eq(customerPriceLevelHistory.changedByUserId, users.id))
    .orderBy(desc(customerPriceLevelHistory.changedAt), desc(customerPriceLevelHistory.id))
    .limit(50);
}
