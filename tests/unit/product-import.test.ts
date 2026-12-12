import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { parseProductCsv, MAX_FILE_BYTES } from "@/lib/import/csv";
import { createPreview } from "@/lib/import/preview";
import type { ExistingProduct } from "@/lib/import/types";

vi.mock("server-only", () => ({}));
import { createPreviewToken, hashFile, hashState, verifyPreviewToken } from "@/lib/import/token";

const encode = (text: string) => new TextEncoder().encode(text);
const header = "part_number,description,list_price,stock\n";
const parse = (text: string) => parseProductCsv("parts.csv", encode(text));
const existing: ExistingProduct = {
  id: "original-id",
  partNumber: "A1",
  description: "Original",
  listPriceCents: 100,
  stockQuantity: 2,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("CSV parsing and validation", () => {
  it("supports BOM, reordered headers, CRLF, quoted commas, quotes, multiline and blanks", () => {
    const result = parse('\uFEFFstock,description,part_number,list_price,extra\r\n\r\n0,"A, ""quoted""\r\nitem", 001x ,0.29,ignored\r\n');
    expect(result.errors).toEqual([]);
    expect(result.warnings[0]).toContain("extra");
    expect(result.records[0].product).toEqual({
      partNumber: "001X", description: 'A, "quoted"\r\nitem', listPriceCents: 29, stockQuantity: 0,
    });
  });

  it.each([
    ["48.50", 4850], ["9.95", 995], ["112.00", 11200], ["14.2", 1420],
    ["0.29", 29], ["19.99", 1999], ["0", 0], ["21474836.47", 2147483647],
  ])("converts %s to %i cents exactly", (value, cents) => {
    expect(parse(`${header}A,Part,${value},1`).records[0].product?.listPriceCents).toBe(cents);
  });

  it.each(["", "-1", "unknown", "1.234", "1e2", "€2", "21474836.48"])("rejects invalid price %s", (value) => {
    expect(parse(`${header}A,Part,${value},1`).records[0].errors.length).toBeGreaterThan(0);
  });

  it.each(["", "-1", "1.5", "1e2", "2147483648"])("rejects invalid stock %s", (value) => {
    expect(parse(`${header}A,Part,1,${value}`).records[0].errors.length).toBeGreaterThan(0);
  });

  it("reports all record errors and zero-price warnings", () => {
    const result = parse(`${header},,,-1\nZ,Free,0,0\nQ,Free but invalid stock,0,-1`);
    expect(result.records[0].errors.join(" ")).toContain("Part number is required");
    expect(result.records[0].errors.join(" ")).toContain("Description is required");
    expect(result.records[0].errors.join(" ")).toContain("List price is required");
    expect(result.records[1].warnings[0]).toContain("zero");
    expect(result.records[2].warnings[0]).toContain("zero");
  });

  it("rejects fields above the declared length limits", () => {
    const result = parse(`${header}${"A".repeat(101)},${"b".repeat(1001)},1,1`);
    expect(result.records[0].errors.join(" ")).toContain("100 characters");
    expect(result.records[0].errors.join(" ")).toContain("1000 characters");
  });

  it("rejects malformed rows but excludes every duplicate even when one is invalid", () => {
    const result = parse(`${header} a1 ,One,1,1\nA1,Other,,2\nB,Too,few\n,,,\n   \n`);
    expect(result.records[0].errors[0]).toContain("Duplicate");
    expect(result.records[1].errors.join(" ")).toContain("Duplicate");
    expect(result.records[2].errors.join(" ")).toContain("wrong number");
    expect(result.records).toHaveLength(4);
    expect(result.records[3].errors.join(" ")).toContain("Part number is required");
  });

  it("rejects invalid files and headers", () => {
    expect(parse("").errors[0]).toContain("empty");
    expect(parse(header).errors[0]).toContain("no data records");
    expect(parse("part_number,description,stock\nA,Part,1").errors[0]).toContain("list_price");
    expect(parse("part_number,description,list_price,stock, STOCK \nA,Part,1,1,1").errors[0]).toContain("duplicate");
    expect(parse(`${header}A,"unclosed,1,1`).errors[0]).toContain("invalid CSV");
    expect(parse(`${header}A,Thing,1,1\n\0`).errors[0]).toContain("binary");
    expect(parseProductCsv("file.csv", new Uint8Array([0xff])).errors[0]).toContain("UTF-8");
    expect(parseProductCsv("file.txt", encode(header)).errors[0]).toContain(".csv");
    expect(parseProductCsv("file.csv", new Uint8Array(MAX_FILE_BYTES + 1)).errors[0]).toContain("5 MiB");
  });

  it("allows 10,000 records and rejects 10,001", () => {
    const row = "A,Part,1,1\n";
    expect(parse(header + row.repeat(10_000)).records).toHaveLength(10_000);
    expect(parse(header + row.repeat(10_001)).errors[0]).toContain("10,000");
  });

  it("validates the original and demonstration files without changing them", () => {
    const sample = (name: string) => parseProductCsv(name, readFileSync(`sample-data/${name}`));
    const original = sample("parts.csv");
    expect(original.errors).toEqual([]);
    expect(original.records.filter((record) => record.errors.length)).toHaveLength(14);
    expect(sample("parts-valid.csv").records.every((record) => !record.errors.length)).toBe(true);
    expect(sample("parts-update.csv").records.every((record) => !record.errors.length)).toBe(true);
    expect(sample("parts-additional-and-changed.csv").records.every((record) => !record.errors.length)).toBe(true);
    const invalid = sample("parts-invalid.csv");
    expect(invalid.records.filter((record) => record.errors.length)).toHaveLength(11);
    expect(invalid.records[11].warnings).toHaveLength(1);
    expect(sample("parts-invalid-headers.csv").errors[0]).toContain("list_price");
  });
});

describe("preview classification and integrity", () => {
  it("classifies new, changed, unchanged, rejected and warnings independently", () => {
    const input = parse(`${header}A1,Original,1,2\nB,New,0,0\nC,Invalid,,1`);
    const preview = createPreview("parts.csv", input.records, [], [existing]);
    expect(preview.records.map((r) => r.status)).toEqual(["UNCHANGED", "NEW", "REJECTED"]);
    expect(preview.summary).toEqual({ total: 3, new: 1, updated: 0, unchanged: 1, rejected: 1, warned: 1 });
    for (const row of ["A1,Changed,1,2", "A1,Original,2,2", "A1,Original,1,3"]) {
      expect(createPreview("x.csv", parse(header + row).records, [], [existing]).records[0].status).toBe("UPDATED");
    }
  });

  it("binds tokens to staff, file, state and expiry and rejects tampering", () => {
    const secret = "test-only-secret";
    const file = hashFile(encode("file"));
    const state = hashState([existing]);
    const token = createPreviewToken("staff", file, state, secret, 1000);
    expect(verifyPreviewToken(token, "staff", file, secret, 2000)?.stateHash).toBe(state);
    expect(verifyPreviewToken(token, "other", file, secret, 2000)).toBeNull();
    expect(verifyPreviewToken(token, "staff", hashFile(encode("other")), secret, 2000)).toBeNull();
    expect(verifyPreviewToken(`${token}x`, "staff", file, secret, 2000)).toBeNull();
    expect(verifyPreviewToken(token, "staff", file, secret, 901000)).toBeNull();
    expect(hashState([{ ...existing, stockQuantity: 3 }])).not.toBe(state);
  });
});
