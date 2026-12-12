import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  getCurrentCustomer: vi.fn(),
  matches: [{
    partNumber: "BRK-1042",
    description: "Front brake pads",
    listPriceCents: 4850,
    stockQuantity: 5,
    id: "internal-id",
    passwordHash: "not-for-customers",
  }],
  calls: 0,
}));

vi.mock("@/lib/auth/server", () => ({ getCurrentCustomer: mocks.getCurrentCustomer }));
vi.mock("@/db", () => ({
  db: {
    select: (selection: Record<string, unknown>) => {
      mocks.calls++;
      return {
        from: () => ({
          where: () => "total" in selection
            ? Promise.resolve([{ total: mocks.matches.length }])
            : { orderBy: () => ({ limit: () => ({ offset: async () => mocks.matches }) }) },
        }),
      };
    },
  },
}));

import { searchProducts } from "@/lib/search/server";

describe("customer search service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.calls = 0;
    mocks.matches[0].stockQuantity = 5;
    mocks.matches[0].listPriceCents = 4850;
  });

  it.each([
    ["BRONZE", 4365], ["SILVER", 4123], ["GOLD", 3880],
  ])("returns only safe fields with current %s customer pricing", async (priceLevel, expected) => {
    mocks.getCurrentCustomer.mockResolvedValue({ id: "own-account", businessName: "Own garage", priceLevel });
    const response = await searchProducts({ q: "brake", customerId: "another-account", priceLevel: "GOLD", discount: "100" });
    expect(response.results?.products).toEqual([{
      partNumber: "BRK-1042",
      description: "Front brake pads",
      tradePriceCents: expected,
      inStock: true,
    }]);
    expect(JSON.stringify(response)).not.toContain("listPriceCents");
    expect(JSON.stringify(response)).not.toContain("stockQuantity");
    expect(JSON.stringify(response)).not.toContain("passwordHash");
    expect(JSON.stringify(response)).not.toContain("another-account");
  });

  it("uses the current account and current product data on every search", async () => {
    mocks.getCurrentCustomer.mockResolvedValue({ businessName: "Garage", priceLevel: "BRONZE" });
    expect((await searchProducts({ q: "brake" })).results?.products[0].tradePriceCents).toBe(4365);
    mocks.getCurrentCustomer.mockResolvedValue({ businessName: "Garage", priceLevel: "GOLD" });
    mocks.matches[0].listPriceCents = 10000;
    mocks.matches[0].stockQuantity = 0;
    expect((await searchProducts({ q: "brake" })).results?.products[0]).toMatchObject({
      tradePriceCents: 8000, inStock: false,
    });
  });

  it("does not query the catalogue for empty or invalid searches", async () => {
    mocks.getCurrentCustomer.mockResolvedValue({ businessName: "Garage", priceLevel: "BRONZE" });
    expect(await searchProducts({})).toHaveProperty("initial", true);
    expect(await searchProducts({ q: "a" })).toHaveProperty("error");
    expect(mocks.calls).toBe(0);
  });

  it("does not search if customer authorization fails", async () => {
    mocks.getCurrentCustomer.mockRejectedValue(new Error("not authorized"));
    await expect(searchProducts({ q: "brake" })).rejects.toThrow("not authorized");
    expect(mocks.calls).toBe(0);
  });

  it("rejects an invalid database price level", async () => {
    mocks.getCurrentCustomer.mockResolvedValue({ businessName: "Garage", priceLevel: "UNKNOWN" });
    await expect(searchProducts({ q: "brake" })).rejects.toThrow("Unrecognised price level");
    expect(mocks.calls).toBe(0);
  });
});
