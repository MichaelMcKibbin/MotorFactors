import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const storage = vi.hoisted(() => ({
  rows: [] as {
    id: string;
    partNumber: string;
    description: string;
    listPriceCents: number;
    stockQuantity: number;
    updatedAt: Date;
  }[],
  staff: true,
  failWrite: false,
  writes: 0,
}));

vi.mock("@/db", async () => {
  const { parts, users } = await import("@/db/schema");
  function select() {
    return {
      from(table: unknown) {
        return {
          where() {
            if (table === users) return { for: async () => storage.staff ? [{ id: "staff" }] : [] };
            if (table === parts) return Promise.resolve(storage.rows.map((row) => ({ ...row })));
            throw new Error("Unexpected table");
          },
        };
      },
    };
  }
  const db = {
    select,
    transaction: async (callback: (tx: object) => Promise<unknown>) => {
      const before = storage.rows.map((row) => ({ ...row }));
      try {
        return await callback({
          select,
          execute: async () => undefined,
          insert: () => ({
            values: (values: typeof storage.rows) => ({
              onConflictDoUpdate: async () => {
                storage.writes++;
                if (storage.failWrite) throw new Error("Simulated database failure");
                for (const value of values) {
                  const index = storage.rows.findIndex((row) => row.partNumber === value.partNumber);
                  if (index >= 0) storage.rows[index] = { ...storage.rows[index], ...value };
                  else storage.rows.push({ ...value, id: "new-id" });
                }
              },
            }),
          }),
        });
      } catch (error) {
        storage.rows = before;
        throw error;
      }
    },
  };
  return { db };
});

import { confirmImport, previewImport } from "@/lib/import/server";

const bytes = new TextEncoder().encode(
  "part_number,description,list_price,stock\nA,Updated,2.50,3\nB,New,1,1\nBAD,Missing price,,1",
);

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", "test-only-secret");
  storage.rows = [{
    id: "original-id",
    partNumber: "A",
    description: "Original",
    listPriceCents: 100,
    stockQuantity: 2,
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  }];
  storage.staff = true;
  storage.failWrite = false;
  storage.writes = 0;
});

describe("import service with simulated persistence", () => {
  it("previews without writes and applies only new and changed valid products", async () => {
    const preview = await previewImport("staff", "parts.csv", bytes);
    expect(preview.preview?.summary).toMatchObject({ new: 1, updated: 1, rejected: 1 });
    expect(storage.writes).toBe(0);
    const result = await confirmImport("staff", "parts.csv", bytes, preview.token!);
    expect(result.result).toMatchObject({ new: 1, updated: 1, rejected: 1 });
    expect(storage.rows).toHaveLength(2);
    expect(storage.rows[0]).toMatchObject({ id: "original-id", description: "Updated", listPriceCents: 250 });
  });

  it("rejects a stale preview before writing", async () => {
    const preview = await previewImport("staff", "parts.csv", bytes);
    storage.rows[0].stockQuantity = 12;
    const result = await confirmImport("staff", "parts.csv", bytes, preview.token!);
    expect(result.error).toContain("catalogue has changed");
    expect(storage.writes).toBe(0);
  });

  it("rejects changed files and other staff identities", async () => {
    const preview = await previewImport("staff", "parts.csv", bytes);
    const differentFile = new TextEncoder().encode("different");
    expect((await confirmImport("staff", "parts.csv", differentFile, preview.token!)).error).toContain("invalid");
    expect((await confirmImport("other", "parts.csv", bytes, preview.token!)).error).toContain("invalid");
    expect(storage.writes).toBe(0);
  });

  it("rechecks staff privileges before mutation", async () => {
    const preview = await previewImport("staff", "parts.csv", bytes);
    storage.staff = false;
    expect((await confirmImport("staff", "parts.csv", bytes, preview.token!)).error).toContain("Staff access");
    expect(storage.writes).toBe(0);
  });

  it("reports failure rather than success when a write fails", async () => {
    const preview = await previewImport("staff", "parts.csv", bytes);
    storage.failWrite = true;
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const result = await confirmImport("staff", "parts.csv", bytes, preview.token!);
    expect(result.error).toContain("No product changes have been saved");
    expect(storage.rows[0].description).toBe("Original");
    log.mockRestore();
  });
});
