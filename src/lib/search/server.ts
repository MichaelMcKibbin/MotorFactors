import "server-only";
import { count, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { parts } from "@/db/schema";
import { getCurrentCustomer } from "@/lib/auth/server";
import { calculateTradePriceCents, getDiscountPercentage } from "@/lib/pricing";
import { escapeSearchPattern, PAGE_SIZE, validateSearchParameters } from "./validation";

export interface TradeProductSearchResult {
  partNumber: string;
  description: string;
  tradePriceCents: number;
  inStock: boolean;
}

export async function searchProducts(input: Record<string, string | string[] | undefined>) {
  const customer = await getCurrentCustomer();
  getDiscountPercentage(customer.priceLevel);
  const context = { businessName: customer.businessName, priceLevel: customer.priceLevel };
  const validation = validateSearchParameters(input);
  if ("error" in validation) return { context, error: validation.error };
  const { q, page } = validation.data;
  if (!q) return { context, initial: true as const };

  const pattern = `%${escapeSearchPattern(q)}%`;
  const condition = or(
    sql`${parts.partNumber} ILIKE ${pattern} ESCAPE ${"\\"}`,
    sql`${parts.description} ILIKE ${pattern} ESCAPE ${"\\"}`,
  );
  try {
    const [totals, matches] = await Promise.all([
      db.select({ total: count() }).from(parts).where(condition),
      db.select({
        partNumber: parts.partNumber,
        description: parts.description,
        listPriceCents: parts.listPriceCents,
        stockQuantity: parts.stockQuantity,
      }).from(parts).where(condition)
        .orderBy(
          sql`CASE WHEN lower(${parts.partNumber}) = lower(${q}) THEN 0 ELSE 1 END`,
          parts.partNumber,
          parts.id,
        )
        .limit(PAGE_SIZE)
        .offset((page - 1) * PAGE_SIZE),
    ]);

    const products: TradeProductSearchResult[] = matches.map((part) => ({
      partNumber: part.partNumber,
      description: part.description,
      tradePriceCents: calculateTradePriceCents(part.listPriceCents, customer.priceLevel),
      inStock: part.stockQuantity > 0,
    }));
    return { context, results: { q, page, total: totals[0].total, products } };
  } catch (error) {
    console.error("Product search failed.", error instanceof Error ? error.name : "Unknown error");
    return { context, error: "We couldn't complete your search at the moment. Please try again." };
  }
}
