import "server-only";
import { priceLevel } from "@/db/schema";

export type PriceLevel = (typeof priceLevel.enumValues)[number];

const discounts: Record<PriceLevel, number> = {
  BRONZE: 10,
  SILVER: 15,
  GOLD: 20,
};

export function getDiscountPercentage(level: unknown): number {
  if (typeof level !== "string" || !Object.hasOwn(discounts, level)) {
    throw new Error("Unrecognised price level.");
  }
  return discounts[level as PriceLevel];
}

export function calculateTradePriceCents(listPriceCents: number, level: unknown): number {
  if (!Number.isSafeInteger(listPriceCents) || listPriceCents < 0 || listPriceCents > 2_147_483_647) {
    throw new RangeError("List price must be a non-negative database integer.");
  }
  return Math.floor((listPriceCents * (100 - getDiscountPercentage(level)) + 50) / 100);
}

export function formatPriceEUR(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > 2_147_483_647) {
    throw new RangeError("Price must be a non-negative database integer.");
  }
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
