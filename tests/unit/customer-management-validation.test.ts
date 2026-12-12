import { describe, expect, it } from "vitest";
import { updatePriceLevelSchema, validateCustomerSearch } from "@/lib/customer-management/validation";

const id = "3423a02f-bcd4-4d67-967b-b3bfe98f7eea";

describe("customer search validation", () => {
  it("accepts empty searches and trims names", () => {
    expect(validateCustomerSearch({}).data).toEqual({ q: "", level: "ALL", page: 1 });
    expect(validateCustomerSearch({ q: "  Oakwood  " }).data?.q).toBe("Oakwood");
  });
  it.each(["ALL", "BRONZE", "SILVER", "GOLD"])("accepts filter %s", (level) => {
    expect(validateCustomerSearch({ level }).success).toBe(true);
  });
  it.each([
    { q: "a".repeat(101) }, { q: ["one", "two"] }, { level: "OTHER" },
    { level: ["GOLD", "ALL"] }, { page: "0" }, { page: "-1" }, { page: "1.5" },
    { page: "50002" }, { page: "999999999999999999999" }, { page: ["1", "2"] },
  ])("rejects malformed or repeated input %#", (input) => {
    expect(validateCustomerSearch(input).success).toBe(false);
  });
});

describe("price level update validation", () => {
  it.each(["BRONZE", "SILVER", "GOLD"])("accepts %s", (newLevel) => {
    expect(updatePriceLevelSchema.safeParse({ customerId: id, expectedVersion: 1, newLevel }).success).toBe(true);
  });
  it.each([
    { expectedVersion: 1, newLevel: "GOLD" },
    { customerId: "bad", expectedVersion: 1, newLevel: "GOLD" },
    { customerId: id, expectedVersion: 1 },
    { customerId: id, expectedVersion: 0, newLevel: "GOLD" },
    { customerId: id, expectedVersion: 1.5, newLevel: "GOLD" },
    { customerId: id, expectedVersion: 1, newLevel: "PLATINUM" },
    { customerId: id, expectedVersion: 1, newLevel: "GOLD", discount: 100 },
    { customerId: id, expectedVersion: 1, newLevel: "GOLD", staffId: id },
    { customerId: id, expectedVersion: 1, newLevel: "GOLD", role: "STAFF" },
  ])("rejects invalid update %#", (input) => {
    expect(updatePriceLevelSchema.safeParse(input).success).toBe(false);
  });
});
