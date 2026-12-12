import { z } from "zod";
import { priceLevel } from "@/db/schema";
import { MAX_PAGE } from "@/lib/search/validation";

export const levelSchema = z.enum(priceLevel.enumValues);
const searchSchema = z.object({
  q: z.string().trim().max(100),
  level: z.union([z.literal("ALL"), levelSchema]),
  page: z.string().regex(/^[1-9]\d*$/)
    .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) <= MAX_PAGE)
    .transform(Number),
}).strict();

export function validateCustomerSearch(input: Record<string, string | string[] | undefined>) {
  return searchSchema.safeParse({ q: input.q ?? "", level: input.level ?? "ALL", page: input.page ?? "1" });
}

export const updatePriceLevelSchema = z.object({
  customerId: z.uuid(),
  expectedLevel: levelSchema,
  newLevel: levelSchema,
}).strict();
