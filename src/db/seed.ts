import "dotenv/config";
import { hash } from "bcryptjs";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { customers, parts, users } from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set before seeding the database.");
}

const configuredDatabaseUrl = databaseUrl;

if (process.env.NODE_ENV === "production") {
  throw new Error("The development seed cannot run in production.");
}

const developmentPassword = "BallykeelDev!2026";
const seededCustomers = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    businessName: "Oakwood Garage",
    email: "oakwood@example.com",
    priceLevel: "BRONZE" as const,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    businessName: "Riverside Motors",
    email: "riverside@example.com",
    priceLevel: "SILVER" as const,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    businessName: "Munster Auto Repairs",
    email: "munster@example.com",
    priceLevel: "GOLD" as const,
  },
];

const seededParts = [
  {
    partNumber: "BRK-1042",
    description: "Front brake pads Ford Focus 2015-2018",
    listPriceCents: 4850,
    stockQuantity: 22,
  },
  {
    partNumber: "FLT-0310",
    description: "Oil filter VW 1.6 TDI",
    listPriceCents: 995,
    stockQuantity: 140,
  },
  {
    partNumber: "BAT-0075",
    description: "075 car battery 12V 60Ah",
    listPriceCents: 11200,
    stockQuantity: 6,
  },
  {
    partNumber: "WPR-2400",
    description: "Wiper blade 24 inch",
    listPriceCents: 1420,
    stockQuantity: 0,
  },
  {
    partNumber: "CLT-5531",
    description: "Clutch kit Toyota Corolla 2009-2013",
    listPriceCents: 26500,
    stockQuantity: 3,
  },
];

async function seedDatabase() {
  const client = postgres(configuredDatabaseUrl, { max: 1 });
  const db = drizzle(client);
  const now = new Date();
  const passwordHash = await hash(developmentPassword, 12);

  try {
    for (const customer of seededCustomers) {
      await db
        .insert(customers)
        .values({
          id: customer.id,
          businessName: customer.businessName,
          priceLevel: customer.priceLevel,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: customers.id,
          set: {
            businessName: customer.businessName,
            priceLevel: customer.priceLevel,
            updatedAt: now,
          },
        });

      await db
        .insert(users)
        .values({
          displayName: customer.businessName,
          email: customer.email,
          passwordHash,
          role: "CUSTOMER",
          customerAccountId: customer.id,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: users.email,
          set: {
            displayName: customer.businessName,
            passwordHash,
            role: "CUSTOMER",
            customerAccountId: customer.id,
            updatedAt: now,
          },
        });
    }

    await db
      .insert(users)
      .values({
        displayName: "Ballykeel Staff",
        email: "staff@ballykeel.example",
        passwordHash,
        role: "STAFF",
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          displayName: "Ballykeel Staff",
          passwordHash,
          role: "STAFF",
          customerAccountId: null,
          updatedAt: now,
        },
      });

    for (const part of seededParts) {
      await db
        .insert(parts)
        .values({ ...part, createdAt: now, updatedAt: now })
        .onConflictDoUpdate({
          target: parts.partNumber,
          set: {
            description: part.description,
            listPriceCents: part.listPriceCents,
            stockQuantity: part.stockQuantity,
            updatedAt: now,
          },
        });
    }

    console.info("Development seed completed.");
  } finally {
    await client.end();
  }
}

void seedDatabase().catch((error: unknown) => {
  console.error("Development seed failed.", error);
  process.exitCode = 1;
});
