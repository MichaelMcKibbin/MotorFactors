import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

vi.mock("server-only", () => ({}));
const identity = vi.hoisted(() => ({ userId: "" }));
vi.mock("@/auth", () => ({
  auth: async () => identity.userId ? { user: { id: identity.userId } } : null,
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string): never => { throw new Error(`redirect:${url}`); },
}));

import { db } from "@/db";
import { previewImport, confirmImport } from "@/lib/import/server";
import { searchProducts } from "@/lib/search/server";
import { changeCustomerPriceLevel, listPriceLevelHistory } from "@/lib/customer-management/server";
import { POST as updateRoute } from "@/app/api/staff/customers/price-level/route";
import { POST as importRoute } from "@/app/api/staff/import/route";

const sql = db.$client;
const execFileAsync = promisify(execFile);
const staffId = "00000000-0000-4000-8000-000000000101";
const customerUserId = "00000000-0000-4000-8000-000000000102";
const customerId = "00000000-0000-4000-8000-000000000103";
const otherId = "00000000-0000-4000-8000-000000000104";
const csv = (rows: string) => new TextEncoder().encode(`part_number,description,list_price,stock\n${rows}`);

async function previewAndConfirm(bytes: Uint8Array) {
  const preview = await previewImport(staffId, "parts.csv", bytes);
  if (!preview.token) throw new Error("Expected a confirmable preview.");
  return confirmImport(staffId, "parts.csv", bytes, preview.token);
}

beforeAll(async () => {
  const [connected] = await sql<{ database: string; username: string }[]>`
    select current_database() as database, current_user as username
  `;
  const testUrl = new URL(process.env.DATABASE_URL!);
  if (connected.database !== "ballykeel_test" ||
      connected.username !== decodeURIComponent(testUrl.username)) {
    throw new Error("Connected database identity does not match the validated test target.");
  }
  await migrate(db, { migrationsFolder: "./drizzle" });
  vi.stubEnv("AUTH_SECRET", "integration-only-signing-secret");
});

beforeEach(async () => {
  await sql`truncate table customer_price_level_history, users, customers, parts`;
  await sql`insert into customers (id, business_name, price_level) values
    (${customerId}, 'Bronze Garage', 'BRONZE'), (${otherId}, 'Other Garage', 'SILVER')`;
  await sql`insert into users (id, display_name, email, password_hash, role, customer_account_id) values
    (${staffId}, 'Staff', 'staff@test.invalid', 'test-hash', 'STAFF', null),
    (${customerUserId}, 'Customer', 'customer@test.invalid', 'test-hash', 'CUSTOMER', ${customerId})`;
  identity.userId = staffId;
});

afterAll(async () => {
  await sql.end();
  vi.unstubAllEnvs();
});

describe("PostgreSQL schema constraints", () => {
  it("enforces uniqueness, enums, checks, required values and relationships", async () => {
    await sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('DUP', 'Part', 100, 1)`;
    await expect(sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('DUP', 'Duplicate', 100, 1)`).rejects.toThrow();
    await expect(sql`insert into users (display_name, email, password_hash, role)
      values ('Duplicate', 'staff@test.invalid', 'hash', 'STAFF')`).rejects.toThrow();
    await expect(sql`insert into customers (business_name, price_level) values ('Bad', 'PLATINUM')`).rejects.toThrow();
    await expect(sql`insert into users (display_name, email, password_hash, role)
      values ('Bad', 'bad@test.invalid', 'hash', 'ADMIN')`).rejects.toThrow();
    await expect(sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('NEG', 'Bad', -1, 0)`).rejects.toThrow();
    await expect(sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('NEG', 'Bad', 0, -1)`).rejects.toThrow();
    await expect(sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('NULL', null, 0, 0)`).rejects.toThrow();
    await expect(sql`insert into users (display_name, email, password_hash, role, customer_account_id)
      values ('Missing', 'missing@test.invalid', 'hash', 'CUSTOMER', ${otherId.replace("104", "999")})`).rejects.toThrow();
    await expect(sql`insert into users (display_name, email, password_hash, role)
      values ('Bad', 'no-account@test.invalid', 'hash', 'CUSTOMER')`).rejects.toThrow();
    await expect(sql`insert into users (display_name, email, password_hash, role, customer_account_id)
      values ('Bad', 'staff-account@test.invalid', 'hash', 'STAFF', ${customerId})`).rejects.toThrow();
  });
});

describe("real catalogue imports and customer searches", () => {
  it("previews without writes and imports accepted records without changing omitted or unchanged products", async () => {
    await sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('OLD', 'Old', 100, 1), ('SAME', 'Same', 200, 2), ('OMITTED', 'Omitted', 300, 3)`;
    const before = await sql`select * from parts order by part_number`;
    await sql`select pg_sleep(0.01)`;
    const bytes = csv("old,Changed,2.50,0\nnew,New part,9.95,4\nSAME,Same,2.00,2\nBAD,Bad,,1\nDUP,One,1,1\ndup,Two,2,2");
    const preview = await previewImport(staffId, "parts.csv", bytes);
    expect(await sql`select * from parts order by part_number`).toEqual(before);
    expect(preview.preview?.summary).toMatchObject({ new: 1, updated: 1, unchanged: 1, rejected: 3 });
    expect(preview.token).toBeTruthy();
    const result = await confirmImport(staffId, "parts.csv", bytes, preview.token!);
    expect(result.result).toMatchObject({ new: 1, updated: 1, unchanged: 1, rejected: 3 });
    const after = await sql`select * from parts order by part_number`;
    expect(after).toHaveLength(4);
    const oldBefore = before.find((row) => row.part_number === "OLD")!;
    const oldAfter = after.find((row) => row.part_number === "OLD")!;
    expect(oldAfter).toMatchObject({ id: oldBefore.id, created_at: oldBefore.created_at, description: "Changed", list_price_cents: 250, stock_quantity: 0 });
    expect(new Date(oldAfter.updated_at).getTime()).toBeGreaterThan(new Date(oldBefore.updated_at).getTime());
    expect(after.find((row) => row.part_number === "SAME")).toEqual(before.find((row) => row.part_number === "SAME"));
    expect(after.find((row) => row.part_number === "OMITTED")).toEqual(before.find((row) => row.part_number === "OMITTED"));
    expect((await confirmImport(staffId, "parts.csv", bytes, preview.token!)).error).toBeTruthy();
    expect(await sql`select * from parts order by part_number`).toEqual(after);

    identity.userId = customerUserId;
    const search = await searchProducts({ q: "new" });
    expect(search.results?.products).toEqual([{ partNumber: "NEW", description: "New part", tradePriceCents: 896, inStock: true }]);
  });

  it("reflects updates and rejects invalid imports without changing search results", async () => {
    await previewAndConfirm(csv("PART,Original,10.00,2"));
    identity.userId = customerUserId;
    expect((await searchProducts({ q: "part" })).results?.products[0]).toMatchObject({ tradePriceCents: 900, inStock: true });
    identity.userId = staffId;
    await previewAndConfirm(csv("PART,Updated,20.00,0"));
    const invalid = await previewImport(staffId, "parts.csv", csv("PART,Invalid,-1,9"));
    expect(invalid.preview?.summary.rejected).toBe(1);
    expect(invalid.token).toBeNull();
    identity.userId = customerUserId;
    expect((await searchProducts({ q: "part" })).results?.products[0]).toMatchObject({ description: "Updated", tradePriceCents: 1800, inStock: false });
  });

  it("rejects stale and tampered confirmations and serializes competing imports", async () => {
    const first = csv("RACE,First,1,1");
    const second = csv("RACE,Second,2,2");
    const firstPreview = await previewImport(staffId, "parts.csv", first);
    const secondPreview = await previewImport(staffId, "parts.csv", second);
    expect((await confirmImport(staffId, "parts.csv", first, `${firstPreview.token}x`)).error).toBeTruthy();
    const outcomes = await Promise.all([
      confirmImport(staffId, "parts.csv", first, firstPreview.token!),
      confirmImport(staffId, "parts.csv", second, secondPreview.token!),
    ]);
    expect(outcomes.filter((result) => result.result)).toHaveLength(1);
    expect(outcomes.filter((result) => result.error)).toHaveLength(1);
    expect(await sql`select part_number from parts where part_number = 'RACE'`).toHaveLength(1);
  });

  it("rolls back earlier batches when PostgreSQL rejects a later batch", async () => {
    await sql`create function integration_reject_fault() returns trigger language plpgsql as $$
      begin if NEW.part_number = 'FAULT0501' then raise exception 'controlled failure'; end if; return NEW; end $$`;
    await sql`create trigger integration_fault before insert on parts for each row execute function integration_reject_fault()`;
    try {
      const rows = Array.from({ length: 501 }, (_, i) => `FAULT${String(i + 1).padStart(4, "0")},Part,1,1`).join("\n");
      const result = await previewAndConfirm(csv(rows));
      expect(result.error).toContain("No product changes have been saved");
      expect(await sql`select id from parts`).toHaveLength(0);
    } finally {
      await sql`drop trigger integration_fault on parts`;
      await sql`drop function integration_reject_fault()`;
    }
  });

  it("searches case-insensitively with literal wildcards, ordering, pagination and safe fields", async () => {
    await sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('BRAKE', 'Exact', 1000, 1), ('BRAKE-A', 'Part', 2000, 0),
      ('X', 'Brake description', 100, 1), ('WILD%_', 'O''Reilly \\ item', 500, 1)`;
    await sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      select 'PAGE-' || lpad(n::text, 2, '0'), 'Page item', 100, 1 from generate_series(1, 21) as n`;
    identity.userId = customerUserId;
    const search = await searchProducts({ q: "brake" });
    expect(search.results?.products.map((p) => p.partNumber)).toEqual(["BRAKE", "BRAKE-A", "X"]);
    expect(Object.keys(search.results!.products[0]).sort()).toEqual(["description", "inStock", "partNumber", "tradePriceCents"]);
    expect((await searchProducts({ q: "%_" })).results?.products.map((p) => p.partNumber)).toEqual(["WILD%_"]);
    expect((await searchProducts({ q: "%%" })).results?.total).toBe(0);
    expect((await searchProducts({ q: "__" })).results?.total).toBe(0);
    expect((await searchProducts({ q: "\\ item" })).results?.products.map((p) => p.partNumber)).toEqual(["WILD%_"]);
    expect((await searchProducts({ q: "O'Reilly" })).results?.total).toBe(1);
    expect((await searchProducts({ q: "' OR 1=1 --" })).results?.total).toBe(0);
    expect((await searchProducts({ q: "' UNION SELECT NULL --" })).results?.total).toBe(0);
    expect((await searchProducts({ q: "'; SELECT 1; --" })).results?.total).toBe(0);
    expect((await searchProducts({ q: "page", page: "1" })).results?.products).toHaveLength(20);
    expect((await searchProducts({ q: "page", page: "2" })).results?.products.map((p) => p.partNumber)).toEqual(["PAGE-21"]);
    expect(await sql`select count(*)::int as total from parts`).toEqual([{ total: 25 }]);
  });
});

describe("customer management and authorization", () => {
  it("applies a price change for the same customer session without modifying other records", async () => {
    await sql`insert into parts (part_number, description, list_price_cents, stock_quantity)
      values ('PRICE', 'Part', 10000, 1)`;
    identity.userId = customerUserId;
    expect((await searchProducts({ q: "price" })).results?.products[0].tradePriceCents).toBe(9000);
    identity.userId = staffId;
    expect((await changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "GOLD" })).status).toBe("updated");
    expect(await sql`select previous_level, new_level, changed_by_user_id, customer_version
      from customer_price_level_history where customer_id = ${customerId}`)
      .toEqual([{ previous_level: "BRONZE", new_level: "GOLD", changed_by_user_id: staffId, customer_version: 2 }]);
    expect((await listPriceLevelHistory())[0]).toMatchObject({ businessName: "Bronze Garage", staffName: "Staff" });
    identity.userId = customerUserId;
    await expect(listPriceLevelHistory()).rejects.toThrow("redirect:/trade");
    expect((await searchProducts({ q: "price" })).results?.products[0].tradePriceCents).toBe(8000);
    expect(await sql`select price_level from customers where id = ${otherId}`).toEqual([{ price_level: "SILVER" }]);
    expect(await sql`select list_price_cents from parts where part_number = 'PRICE'`).toEqual([{ list_price_cents: 10000 }]);
  });

  describe("development seed against the isolated database", () => {
    const runSeed = () => execFileAsync(process.execPath, ["--import", "tsx", "src/db/seed.ts"], {
      env: { ...process.env, ALLOW_DEMO_SEED: "true", NODE_ENV: "test" },
      timeout: 15_000,
    });

    it("is repeatable and preserves existing passwords, levels and product data", async () => {
      await runSeed();
      await sql`update users set password_hash = 'preserved-hash' where email = 'oakwood@example.com'`;
      await sql`update customers set price_level = 'GOLD' where id = '00000000-0000-4000-8000-000000000001'`;
      await sql`update parts set list_price_cents = 1, stock_quantity = 0 where part_number = 'BRK-1042'`;
      await runSeed();
      expect(await sql`select password_hash from users where email = 'oakwood@example.com'`).toEqual([{ password_hash: "preserved-hash" }]);
      expect(await sql`select price_level from customers where id = '00000000-0000-4000-8000-000000000001'`).toEqual([{ price_level: "GOLD" }]);
      expect(await sql`select list_price_cents, stock_quantity from parts where part_number = 'BRK-1042'`).toEqual([{ list_price_cents: 1, stock_quantity: 0 }]);
    }, 40_000);

    it("rejects conflicting demonstration identities without partial seed writes", async () => {
      await sql`insert into users (display_name, email, password_hash, role)
        values ('Existing', 'oakwood@example.com', 'preserve', 'STAFF')`;
      await expect(runSeed()).rejects.toThrow();
      expect(await sql`select password_hash, role from users where email = 'oakwood@example.com'`).toEqual([{ password_hash: "preserve", role: "STAFF" }]);
      expect(await sql`select part_number from parts`).toHaveLength(0);
      expect(await sql`select id from customers`).toHaveLength(2);
    }, 20_000);
  });

  it("rejects invalid and no-op updates and allows at most one competing update", async () => {
    const before = await sql`select * from customers where id = ${customerId}`;
    expect((await changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "BRONZE" })).status).toBe("unchanged");
    expect((await changeCustomerPriceLevel({ customerId: "bad", expectedVersion: 1, newLevel: "GOLD" })).status).toBe("invalid");
    expect((await changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "OTHER" })).status).toBe("invalid");
    expect(await sql`select * from customers where id = ${customerId}`).toEqual(before);
    const outcomes = await Promise.all([
      changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "GOLD" }),
      changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "SILVER" }),
    ]);
    expect(outcomes.map((item) => item.status).sort()).toEqual(["stale", "updated"]);
    expect(await sql`select version from customers where id = ${customerId}`).toEqual([{ version: 2 }]);
    expect(await sql`select id from customer_price_level_history`).toHaveLength(1);
  });

  it("rejects ABA updates based on an old version", async () => {
    expect((await changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "GOLD" })).status).toBe("updated");
    expect((await changeCustomerPriceLevel({ customerId, expectedVersion: 2, newLevel: "BRONZE" })).status).toBe("updated");
    expect((await changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "SILVER" })).status).toBe("stale");
    expect(await sql`select price_level, version from customers where id = ${customerId}`)
      .toEqual([{ price_level: "BRONZE", version: 3 }]);
    expect(await sql`select id from customer_price_level_history`).toHaveLength(2);
  });

  it("rolls back the update and version when audit insertion fails", async () => {
    await sql`create function integration_reject_history() returns trigger language plpgsql as $$
      begin raise exception 'controlled audit failure'; end $$`;
    await sql`create trigger integration_history_fault before insert on customer_price_level_history
      for each row execute function integration_reject_history()`;
    try {
      await expect(changeCustomerPriceLevel({ customerId, expectedVersion: 1, newLevel: "GOLD" })).rejects.toThrow();
      expect(await sql`select price_level, version from customers where id = ${customerId}`)
        .toEqual([{ price_level: "BRONZE", version: 1 }]);
      expect(await sql`select id from customer_price_level_history`).toHaveLength(0);
    } finally {
      await sql`drop trigger integration_history_fault on customer_price_level_history`;
      await sql`drop function integration_reject_history()`;
    }
  });

  it("rejects customer and anonymous direct mutations without changing data", async () => {
    const before = await sql`select * from customers order by id`;
    for (const userId of [customerUserId, ""]) {
      identity.userId = userId;
      const response = await updateRoute(new Request("http://localhost:3000/api/staff/customers/price-level", {
        method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ customerId, expectedVersion: 1, newLevel: "GOLD" }),
      }));
      expect(response.status).toBe(403);
      expect((await importRoute(new Request("http://localhost:3000/api/staff/import", { method: "POST" }))).status).toBe(403);
    }
    expect(await sql`select * from customers order by id`).toEqual(before);
    expect(await sql`select * from parts`).toHaveLength(0);
    expect(await sql`select * from customer_price_level_history`).toHaveLength(0);
  });
});
