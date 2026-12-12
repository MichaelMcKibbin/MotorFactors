import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { calculateTradePriceCents, formatPriceEUR, getDiscountPercentage } from "@/lib/pricing";

describe("trade pricing", () => {
  it.each([["BRONZE", 10], ["SILVER", 15], ["GOLD", 20]])("defines %s discount as %i%%", (level, discount) => {
    expect(getDiscountPercentage(level)).toBe(discount);
  });

  it.each([
    [10000, "BRONZE", 9000], [10000, "SILVER", 8500], [10000, "GOLD", 8000],
    [4850, "BRONZE", 4365], [4850, "SILVER", 4123], [4850, "GOLD", 3880],
    [995, "BRONZE", 896], [995, "SILVER", 846], [995, "GOLD", 796],
    [11200, "BRONZE", 10080], [11200, "SILVER", 9520], [11200, "GOLD", 8960],
    [1420, "BRONZE", 1278], [1420, "SILVER", 1207], [1420, "GOLD", 1136],
    [26500, "BRONZE", 23850], [26500, "SILVER", 22525], [26500, "GOLD", 21200],
    [0, "BRONZE", 0], [0, "SILVER", 0], [0, "GOLD", 0],
    [1, "GOLD", 1], [1, "SILVER", 1], [3, "SILVER", 3],
    [5, "BRONZE", 5], [4, "BRONZE", 4], [6, "BRONZE", 5],
    [2147483647, "GOLD", 1717986918],
  ])("prices %i cents at %s as %i cents", (list, level, expected) => {
    expect(calculateTradePriceCents(list, level)).toBe(expected);
  });

  it.each([-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER, 2147483648])("rejects invalid cents %s", (value) => {
    expect(() => calculateTradePriceCents(value, "BRONZE")).toThrow();
  });

  it.each(["OTHER", "bronze", "", null, "__proto__"])("rejects invalid level %s", (level) => {
    expect(() => getDiscountPercentage(level)).toThrow();
    expect(() => calculateTradePriceCents(100, level)).toThrow();
  });

  it("formats euro values with two decimal places", () => {
    expect(formatPriceEUR(0)).toBe("€0.00");
    expect(formatPriceEUR(29)).toBe("€0.29");
    expect(formatPriceEUR(123456)).toBe("€1,234.56");
  });
});
