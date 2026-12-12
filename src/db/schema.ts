import {
  check,
  integer,
  index,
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
  version: integer("version").default(1).notNull(),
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

export const customerPriceLevelHistory = pgTable(
  "customer_price_level_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "restrict" }),
    previousLevel: priceLevel("previous_level").notNull(),
    newLevel: priceLevel("new_level").notNull(),
    changedByUserId: uuid("changed_by_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    changedAt: timestamp("changed_at", { withTimezone: true }).defaultNow().notNull(),
    customerVersion: integer("customer_version").notNull(),
  },
  (table) => [
    index("customer_price_level_history_changed_at_idx").on(table.changedAt),
    index("customer_price_level_history_customer_id_idx").on(table.customerId),
    check("customer_price_level_history_changed_check", sql`${table.previousLevel} <> ${table.newLevel}`),
  ],
);
