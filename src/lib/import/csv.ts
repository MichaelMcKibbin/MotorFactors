import Papa from "papaparse";
import { z } from "zod";
import type { ImportRecord, Product } from "./types";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_RECORDS = 10_000;
const MAX_INTEGER = 2_147_483_647;
const requiredHeaders = ["part_number", "description", "list_price", "stock"];

function withinIntegerRange(value: string): boolean {
  const significant = value.replace(/^0+/, "") || "0";
  return significant.length <= 10 && Number(significant) <= MAX_INTEGER;
}

const rowSchema = z.object({
  partNumber: z.string().trim().min(1, "Part number is required.")
    .transform((value) => value.toUpperCase())
    .pipe(z.string().max(100, "Part number must be at most 100 characters.")),
  description: z.string().trim().min(1, "Description is required.")
    .max(1000, "Description must be at most 1000 characters."),
  listPrice: z.string().trim().superRefine((value, context) => {
    if (!value) {
      context.addIssue({ code: "custom", message: "List price is required." });
    } else if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
      context.addIssue({ code: "custom", message: "List price must be a non-negative amount with no more than two decimal places." });
    } else {
      const [whole, fraction = ""] = value.split(".");
      if (!withinIntegerRange(whole + fraction.padEnd(2, "0"))) {
        context.addIssue({ code: "custom", message: "List price exceeds the supported maximum." });
      }
    }
  }),
  stock: z.string().trim().superRefine((value, context) => {
    if (!value) context.addIssue({ code: "custom", message: "Stock is required." });
    else if (!/^\d+$/.test(value)) context.addIssue({ code: "custom", message: "Stock must be a non-negative whole number." });
    else if (!withinIntegerRange(value)) context.addIssue({ code: "custom", message: "Stock exceeds the supported maximum." });
  }),
});

export type ParsedFile =
  | { errors: string[]; warnings: string[]; records: ImportRecord[] }
  | { errors: string[]; warnings: string[]; records: [] };

export function parseProductCsv(filename: string, bytes: Uint8Array): ParsedFile {
  const fail = (message: string): ParsedFile => ({ errors: [message], warnings: [], records: [] });
  if (!filename.toLowerCase().endsWith(".csv")) return fail("Select a .csv file.");
  if (bytes.length === 0) return fail("The uploaded file is empty.");
  if (bytes.length > MAX_FILE_BYTES) return fail("The file exceeds the 5 MiB limit.");

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return fail("The file must be valid UTF-8 text.");
  }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) return fail("The file contains invalid or binary content.");

  const parsedRows: string[][] = [];
  let malformed = false;
  Papa.parse<string[]>(text, {
    delimiter: ",",
    skipEmptyLines: true,
    dynamicTyping: false,
    step(result, parser) {
      if (result.errors.length) malformed = true;
      if (result.data.length === 1 && result.data[0].trim() === "") return;
      parsedRows.push(result.data);
      if (parsedRows.length > MAX_RECORDS + 1) parser.abort();
    },
  });
  if (malformed) return fail("The file contains invalid CSV quoting or structure.");
  const [header, ...rows] = parsedRows;
  if (!header) return fail("The uploaded file is empty.");
  const headers = header.map((name) => name.replace(/^\uFEFF/, "").trim().toLowerCase());
  if (new Set(headers).size !== headers.length) return fail("The file contains duplicate column names.");
  const missing = requiredHeaders.filter((name) => !headers.includes(name));
  if (missing.length) return fail(`Missing required columns: ${missing.join(", ")}.`);
  if (rows.length === 0) return fail("The file contains no data records.");
  if (rows.length > MAX_RECORDS) return fail("The file exceeds the 10,000 record limit.");
  const extraHeaders = headers.filter((name) => !requiredHeaders.includes(name));
  const warnings = extraHeaders.length ? [`Additional columns ignored: ${extraHeaders.join(", ")}.`] : [];
  const index = (name: string) => headers.indexOf(name);

  const records = rows.map((row, i): ImportRecord => {
    const raw = {
      partNumber: row[index("part_number")] ?? "",
      description: row[index("description")] ?? "",
      listPrice: row[index("list_price")] ?? "",
      stock: row[index("stock")] ?? "",
    };
    const result = rowSchema.safeParse(raw);
    const errors = row.length !== headers.length ? ["Record has the wrong number of columns."] : [];
    if (!result.success) {
      for (const issue of result.error.issues) {
        if (!errors.includes(issue.message)) errors.push(issue.message);
      }
    }
    let product: Product | null = null;
    const recordWarnings: string[] = [];
    const price = rowSchema.shape.listPrice.safeParse(raw.listPrice);
    if (price.success && Number(price.data) === 0) {
      recordWarnings.push("List price is zero. Please verify that this is intentional.");
    }
    if (result.success) {
      const [whole, fraction = ""] = result.data.listPrice.split(".");
      const listPriceCents = Number((whole + fraction.padEnd(2, "0")).replace(/^0+/, "") || "0");
      product = {
        partNumber: result.data.partNumber,
        description: result.data.description,
        listPriceCents,
        stockQuantity: Number(result.data.stock),
      };
    }
    return {
      recordNumber: i + 1,
      partNumber: raw.partNumber.trim().toUpperCase(),
      product,
      errors,
      warnings: recordWarnings,
    };
  });

  const occurrences = new Map<string, number[]>();
  for (const record of records) {
    if (!record.partNumber) continue;
    const numbers = occurrences.get(record.partNumber) ?? [];
    numbers.push(record.recordNumber);
    occurrences.set(record.partNumber, numbers);
  }
  for (const record of records) {
    const numbers = occurrences.get(record.partNumber);
    if (numbers && numbers.length > 1) {
      const listed = numbers.slice(0, 20).join(", ");
      const remaining = numbers.length > 20 ? ` and ${numbers.length - 20} more` : "";
      record.errors.push(`Duplicate part number ${record.partNumber} in records ${listed}${remaining}; all are excluded.`);
    }
  }
  return { errors: [], warnings, records };
}
