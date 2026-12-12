import { beforeEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  requireStaff: vi.fn(),
  selected: [] as Record<string, unknown>[],
  selection: {} as Record<string, unknown>,
  conditions: [] as SQL[],
  order: [] as unknown[],
  offset: 0,
  total: 1,
  current: { id: "3423a02f-bcd4-4d67-967b-b3bfe98f7eea", businessName: "Garage", priceLevel: "BRONZE", version: 1 },
  exists: true,
  updateMatches: true,
  updateSet: vi.fn(),
  updateWhere: vi.fn(),
  audit: vi.fn(),
}));
vi.mock("@/lib/auth/server", () => ({ getCurrentUser: mocks.getCurrentUser, requireStaff: mocks.requireStaff }));
vi.mock("@/db", () => ({
  db: {
    select: (selection: Record<string, unknown>) => {
      mocks.selected.push(selection);
      mocks.selection = selection;
      return { from: () => ({ where: (condition: SQL) => {
        mocks.conditions.push(condition);
        if ("total" in selection) return Promise.resolve([{ total: mocks.total }]);
        return {
          for: async (mode: string) => mode === "share" ? [{ id: "staff" }] : mocks.exists ? [mocks.current] : [],
          orderBy: (...order: unknown[]) => {
            mocks.order = order;
            return { limit: () => ({ offset: async (offset: number) => { mocks.offset = offset; return [mocks.current]; } }) };
          },
        };
      } }) };
    },
    update: () => ({
      set: (values: unknown) => {
        mocks.updateSet(values);
        return { where: (condition: SQL) => {
          mocks.updateWhere(condition);
          return { returning: async () => mocks.updateMatches ? [{ businessName: "Garage", version: 2 }] : [] };
        } };
      },
    }),
    insert: () => ({ values: async (values: unknown) => { mocks.audit(values); } }),
    transaction: async (callback: (tx: unknown) => Promise<unknown>) => callback({
      select: () => ({ from: () => ({ where: () => ({
        for: async (mode: string) => mode === "share" ? [{ id: "staff" }] : mocks.exists ? [mocks.current] : [],
      }) }) }),
      update: () => ({ set: (values: unknown) => {
        mocks.updateSet(values);
        return { where: (condition: SQL) => {
          mocks.updateWhere(condition);
          return { returning: async () => mocks.updateMatches ? [{ businessName: "Garage", version: 2 }] : [] };
        } };
      } }),
      insert: () => ({ values: async (values: unknown) => { mocks.audit(values); } }),
    }),
  },
}));
import { changeCustomerPriceLevel, listCustomers } from "@/lib/customer-management/server";

const id = "3423a02f-bcd4-4d67-967b-b3bfe98f7eea";
const staff = { id: "staff", role: "STAFF", customerAccountId: null };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.selected = [];
  mocks.conditions = [];
  mocks.order = [];
  mocks.offset = 0;
  mocks.total = 1;
  mocks.current.priceLevel = "BRONZE";
  mocks.current.version = 1;
  mocks.exists = true;
  mocks.updateMatches = true;
  mocks.getCurrentUser.mockResolvedValue(staff);
  mocks.requireStaff.mockResolvedValue(staff);
});

describe("staff customer listing", () => {
  it("authorizes and selects only account fields", async () => {
    expect((await listCustomers({ q: "Garage", level: "BRONZE" })).results?.total).toBe(1);
    expect(mocks.requireStaff).toHaveBeenCalledOnce();
    expect(Object.keys(mocks.selected[1])).toEqual(["id", "businessName", "priceLevel", "version", "updatedAt"]);
  });
  it("does not query when authorization fails", async () => {
    mocks.requireStaff.mockRejectedValue(new Error("not staff"));
    await expect(listCustomers({})).rejects.toThrow("not staff");
    expect(mocks.selected).toHaveLength(0);
  });
  it("does not query for invalid filters", async () => {
    expect(await listCustomers({ level: "INVALID" })).toHaveProperty("error");
    expect(mocks.selected).toHaveLength(0);
  });
  it("parameterizes literal search and filtering and clamps out-of-range pages", async () => {
    mocks.total = 21;
    const result = await listCustomers({ q: "a%_\\", level: "GOLD", page: "99" });
    expect(result.results?.page).toBe(2);
    expect(mocks.offset).toBe(20);
    expect(mocks.order).toHaveLength(2);
    const query = new PgDialect().sqlToQuery(mocks.conditions[0]);
    expect(query.sql).toContain("ILIKE");
    expect(query.sql).toContain('"price_level"');
    expect(query.params).toContain("%a\\%\\_\\\\%");
    expect(query.params).toContain("GOLD");
  });
});

describe("price-level update", () => {
  it.each([
    ["BRONZE", "SILVER"], ["BRONZE", "GOLD"], ["SILVER", "BRONZE"],
    ["SILVER", "GOLD"], ["GOLD", "BRONZE"], ["GOLD", "SILVER"],
  ])("updates %s to %s using an atomic version condition and audit", async (previous, next) => {
    mocks.current.priceLevel = previous;
    const result = await changeCustomerPriceLevel({ customerId: id, expectedVersion: 1, newLevel: next });
    expect(result).toMatchObject({ status: "updated", previousLevel: previous, newLevel: next });
    expect(mocks.updateSet.mock.calls[0][0]).toHaveProperty("updatedAt");
    expect(Object.keys(mocks.updateSet.mock.calls[0][0])).toEqual(["priceLevel", "version", "updatedAt"]);
    const query = new PgDialect().sqlToQuery(mocks.updateWhere.mock.calls[0][0]);
    expect(query.sql).toContain('"id"');
    expect(query.sql).toContain('"version"');
    expect(query.params).toContain(id);
    expect(query.params).toContain(1);
    expect(mocks.audit).toHaveBeenCalledWith({ customerId: id, previousLevel: previous, newLevel: next, changedByUserId: "staff", customerVersion: 2 });
  });
  it.each([null, { id: "customer", role: "CUSTOMER" }, { id: "x", role: "UNKNOWN" }])("rejects unauthorized users", async (user) => {
    mocks.getCurrentUser.mockResolvedValue(user);
    expect(await changeCustomerPriceLevel({ customerId: id, expectedVersion: 1, newLevel: "GOLD", role: "STAFF" })).toEqual({ status: "forbidden" });
    expect(mocks.selected).toHaveLength(0);
    expect(mocks.updateSet).not.toHaveBeenCalled();
  });
  it("rejects unexpected fields before querying", async () => {
    expect(await changeCustomerPriceLevel({ customerId: id, expectedVersion: 1, newLevel: "GOLD", role: "STAFF" })).toEqual({ status: "invalid" });
    expect(mocks.selected).toHaveLength(0);
  });
  it("rejects missing customers and no-op changes without mutation", async () => {
    mocks.exists = false;
    expect(await changeCustomerPriceLevel({ customerId: id, expectedVersion: 1, newLevel: "GOLD" })).toEqual({ status: "not_found" });
    mocks.exists = true;
    expect(await changeCustomerPriceLevel({ customerId: id, expectedVersion: 1, newLevel: "BRONZE" })).toEqual({ status: "unchanged" });
    expect(mocks.updateSet).not.toHaveBeenCalled();
  });
  it("rejects stale reads and races during the conditional update", async () => {
    mocks.current.version = 2;
    expect(await changeCustomerPriceLevel({ customerId: id, expectedVersion: 1, newLevel: "GOLD" })).toEqual({ status: "stale" });
    expect(mocks.updateSet).not.toHaveBeenCalled();
    mocks.current.version = 1;
    mocks.updateMatches = false;
    expect(await changeCustomerPriceLevel({ customerId: id, expectedVersion: 1, newLevel: "GOLD" })).toEqual({ status: "stale" });
    expect(mocks.audit).not.toHaveBeenCalled();
  });
});
