import "dotenv/config";
import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { customers, parts, users } from "./schema";
import { validateSeedTarget } from "./seed-safety";

const configuredDatabaseUrl = validateSeedTarget({
  databaseUrl: process.env.DATABASE_URL,
  nodeEnv: process.env.NODE_ENV,
  allowDemoSeed: process.env.ALLOW_DEMO_SEED,
});

class SeedConflictError extends Error {}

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

  try {
    const passwordHash = await hash(developmentPassword, 12);
    await db.transaction(async (tx) => {
      for (const customer of seededCustomers) {
        const [existingCustomer] = await tx.select().from(customers)
          .where(eq(customers.id, customer.id)).limit(1);
        const [existingUser] = await tx.select().from(users)
          .where(eq(users.email, customer.email)).limit(1);
        if (existingUser && (existingUser.role !== "CUSTOMER" ||
            existingUser.customerAccountId !== customer.id)) {
          throw new SeedConflictError("A demonstration user conflicts with an existing identity.");
        }
        if (existingCustomer && !existingUser &&
            existingCustomer.businessName !== customer.businessName) {
          throw new SeedConflictError("A demonstration customer conflicts with an existing account.");
        }
        await tx
          .insert(customers)
          .values({
            id: customer.id,
            businessName: customer.businessName,
            priceLevel: customer.priceLevel,
          })
          .onConflictDoNothing({ target: customers.id });
        const [actualCustomer] = await tx.select().from(customers)
          .where(eq(customers.id, customer.id)).limit(1);
        if (!actualCustomer || (!existingUser && actualCustomer.businessName !== customer.businessName)) {
          throw new SeedConflictError("A demonstration customer conflicts with an existing account.");
        }

        await tx
          .insert(users)
          .values({
            displayName: customer.businessName,
            email: customer.email,
            passwordHash,
            role: "CUSTOMER",
            customerAccountId: customer.id,
          })
          .onConflictDoNothing({ target: users.email });
        const [actualUser] = await tx.select().from(users)
          .where(eq(users.email, customer.email)).limit(1);
        if (!actualUser || actualUser.role !== "CUSTOMER" ||
            actualUser.customerAccountId !== customer.id) {
          throw new SeedConflictError("A demonstration user conflicts with an existing identity.");
        }
      }

      const [existingStaff] = await tx.select().from(users)
        .where(eq(users.email, "staff@ballykeel.example")).limit(1);
      if (existingStaff && (existingStaff.role !== "STAFF" || existingStaff.customerAccountId !== null)) {
        throw new SeedConflictError("The demonstration staff user conflicts with an existing identity.");
      }
      await tx
        .insert(users)
        .values({
          displayName: "Ballykeel Staff",
          email: "staff@ballykeel.example",
          passwordHash,
          role: "STAFF",
        })
        .onConflictDoNothing({ target: users.email });
      const [actualStaff] = await tx.select().from(users)
        .where(eq(users.email, "staff@ballykeel.example")).limit(1);
      if (!actualStaff || actualStaff.role !== "STAFF" || actualStaff.customerAccountId !== null) {
        throw new SeedConflictError("The demonstration staff user conflicts with an existing identity.");
      }
      for (const part of seededParts) {
        await tx
          .insert(parts)
          .values(part)
          .onConflictDoNothing({ target: parts.partNumber });
      }
    });

    console.info("Development seed completed.");
  } finally {
    await client.end();
  }
}

void seedDatabase().catch((error: unknown) => {
  console.error("Development seed failed.", error instanceof SeedConflictError
    ? error.message
    : error instanceof Error ? error.name : "Unknown error");
  process.exitCode = 1;
});
