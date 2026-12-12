import { z } from "zod";

export const PAGE_SIZE = 20;
export const MAX_PAGE = 50_001;

const parameters = z.object({
  q: z.string().trim().max(100, "Search terms must be at most 100 characters.")
    .refine((value) => value.length === 0 || value.length >= 2, "Enter at least 2 characters."),
  page: z.string().regex(/^[1-9]\d*$/, "Page must be a positive whole number.")
    .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) <= MAX_PAGE, "Page number is too large.")
    .transform(Number),
}).strict();

export function validateSearchParameters(input: Record<string, string | string[] | undefined>) {
  const parsed = parameters.safeParse({ q: input.q ?? "", page: input.page ?? "1" });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid search parameters." } as const;
  }
  return { data: parsed.data } as const;
}

export function escapeSearchPattern(term: string): string {
  return term.replace(/[\\%_]/g, "\\$&");
}
