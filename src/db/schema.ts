import {
  check,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const userRole = pgEnum("user_role", ["STAFF", "CUSTOMER"]);
export const priceLevel = pgEnum("price_level", ["BRONZE", "SILVER", "GOLD"]);

export const customers = pgTable("customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  businessName: text("business_name").notNull(),
  priceLevel: priceLevel("price_level").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    displayName: text("display_name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull(),
    customerAccountId: uuid("customer_account_id").references(
      () => customers.id,
      { onDelete: "restrict" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    check(
      "users_customer_role_check",
      sql`(${table.role} = 'STAFF' AND ${table.customerAccountId} IS NULL) OR (${table.role} = 'CUSTOMER' AND ${table.customerAccountId} IS NOT NULL)`,
    ),
  ],
);

export const parts = pgTable(
  "parts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    partNumber: text("part_number").notNull(),
    description: text("description").notNull(),
    listPriceCents: integer("list_price_cents").notNull(),
    stockQuantity: integer("stock_quantity").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("parts_part_number_unique").on(table.partNumber),
    check("parts_list_price_non_negative", sql`${table.listPriceCents} >= 0`),
    check("parts_stock_quantity_non_negative", sql`${table.stockQuantity} >= 0`),
  ],
);
