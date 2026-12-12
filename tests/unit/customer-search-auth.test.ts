import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  session: null as null | { user: { id: string; role: string; customerAccountId: string } },
  user: null as null | { id: string; displayName: string; role: string; customerAccountId: string | null },
  account: null as null | { id: string; businessName: string; priceLevel: string },
  unavailable: false,
}));
vi.mock("@/auth", () => ({ auth: async () => state.session }));
vi.mock("next/navigation", () => ({
  redirect: (url: string): never => { throw new Error(`redirect:${url}`); },
}));
vi.mock("@/db", async () => {
  const { users, customers } = await import("@/db/schema");
  return {
    db: {
      select: () => ({
        from: (table: unknown) => ({
          where: () => ({
            limit: async () => {
              if (state.unavailable) throw new Error("database unavailable");
              return table === users
                ? (state.user ? [state.user] : [])
                : table === customers && state.account ? [state.account] : [];
            },
          }),
        }),
      }),
    },
  };
});

import { getCurrentCustomer } from "@/lib/auth/server";

beforeEach(() => {
  state.session = { user: { id: "user", role: "STAFF", customerAccountId: "forged" } };
  state.user = { id: "user", displayName: "User", role: "CUSTOMER", customerAccountId: "own" };
  state.account = { id: "own", businessName: "Own garage", priceLevel: "BRONZE" };
  state.unavailable = false;
});

describe("current customer authorization", () => {
  it("rejects anonymous users", async () => {
    state.session = null;
    await expect(getCurrentCustomer()).rejects.toThrow("redirect:/login");
  });

  it("rejects staff even if the session claims a customer identity", async () => {
    state.session!.user.role = "CUSTOMER";
    state.user = { id: "user", displayName: "Staff", role: "STAFF", customerAccountId: null };
    await expect(getCurrentCustomer()).rejects.toThrow("redirect:/staff");
  });

  it("uses the current database user association rather than session claims", async () => {
    await expect(getCurrentCustomer()).resolves.toEqual({
      id: "own", businessName: "Own garage", priceLevel: "BRONZE",
    });
  });

  it("rejects customers without a valid associated account", async () => {
    state.account = null;
    await expect(getCurrentCustomer()).rejects.toThrow("redirect:/login");
  });

  it("fails closed when the database cannot verify the session", async () => {
    state.unavailable = true;
    await expect(getCurrentCustomer()).rejects.toThrow("database unavailable");
  });
});
