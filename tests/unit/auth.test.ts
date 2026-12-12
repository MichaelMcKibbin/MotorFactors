import { compare, hash } from "bcryptjs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  authenticateCredentials,
  type CredentialDependencies,
  type CredentialRecord,
} from "@/lib/auth/credentials";
import { findCurrentCustomerAccount } from "@/lib/auth/customer-account";
import { hasRole, type AuthenticatedUser } from "@/lib/auth/types";

const developmentPassword = "BallykeelDev!2026";
let passwordHash: string;

const customerRecord = (overrides: Partial<CredentialRecord> = {}): CredentialRecord => ({
  id: "user-customer-1",
  displayName: "Oakwood Garage",
  passwordHash,
  role: "CUSTOMER",
  customerAccountId: "customer-1",
  ...overrides,
});

function dependencies(
  records: CredentialRecord[],
  customerIds: string[] = ["customer-1"],
): CredentialDependencies {
  return {
    findUserByEmail: async (email) =>
      records.find((record) => (record.role === "STAFF"
        ? email === "staff@ballykeel.example"
        : email === "oakwood@example.com")) ?? null,
    customerExists: async (id) => customerIds.includes(id),
    verifyPassword: compare,
  };
}

beforeAll(async () => {
  passwordHash = await hash(developmentPassword, 4);
});

describe("credential authentication", () => {
  it("accepts valid staff credentials and returns only safe identity fields", async () => {
    const record = customerRecord({
      displayName: "Ballykeel Staff",
      role: "STAFF",
      customerAccountId: null,
    });
    const user = await authenticateCredentials(
      { email: " STAFF@BALLYKEEL.EXAMPLE ", password: developmentPassword },
      dependencies([record]),
    );

    expect(user).toEqual({
      id: record.id,
      displayName: record.displayName,
      role: "STAFF",
      customerAccountId: null,
    });
    expect(user).not.toHaveProperty("passwordHash");
  });

  it("accepts valid customer credentials", async () => {
    await expect(
      authenticateCredentials(
        { email: "oakwood@example.com", password: developmentPassword },
        dependencies([customerRecord()]),
      ),
    ).resolves.toMatchObject({ role: "CUSTOMER", customerAccountId: "customer-1" });
  });

  it("does not accept a browser-supplied role as the authenticated role", async () => {
    await expect(
      authenticateCredentials(
        {
          email: "oakwood@example.com",
          password: developmentPassword,
          role: "STAFF",
        },
        dependencies([customerRecord()]),
      ),
    ).resolves.toMatchObject({ role: "CUSTOMER" });
  });

  it("rejects incorrect passwords and unknown email addresses", async () => {
    const deps = dependencies([customerRecord()]);

    await expect(
      authenticateCredentials(
        { email: "oakwood@example.com", password: "incorrect" },
        deps,
      ),
    ).resolves.toBeNull();
    await expect(
      authenticateCredentials(
        { email: "missing@example.com", password: developmentPassword },
        deps,
      ),
    ).resolves.toBeNull();
  });

  it("performs password verification for unknown accounts without accepting a match", async () => {
    const verifyPassword = vi.fn().mockResolvedValue(true);
    const deps = { ...dependencies([]), verifyPassword };
    expect(await authenticateCredentials({ email: "missing@example.com", password: "anything" }, deps)).toBeNull();
    expect(verifyPassword).toHaveBeenCalledOnce();
    expect(verifyPassword.mock.calls[0][1]).toMatch(/^\$2[ab]\$12\$/);
    expect(await compare("public dummy password", verifyPassword.mock.calls[0][1])).toBe(true);
    const knownVerify = vi.fn().mockResolvedValue(false);
    await authenticateCredentials({ email: "oakwood@example.com", password: "incorrect" }, {
      ...dependencies([customerRecord()]), verifyPassword: knownVerify,
    });
    expect(knownVerify).toHaveBeenCalledOnce();
    expect(knownVerify.mock.calls[0][1]).toBe(passwordHash);
  });

  it("rejects missing credentials and invalid email formats", async () => {
    const deps = dependencies([customerRecord()]);

    await expect(authenticateCredentials({}, deps)).resolves.toBeNull();
    await expect(
      authenticateCredentials(
        { email: "not-an-email", password: developmentPassword },
        deps,
      ),
    ).resolves.toBeNull();
  });

  it("rejects unrecognised roles and customers without a valid account", async () => {
    const deps = dependencies([customerRecord({ role: "ADMIN" })]);
    await expect(
      authenticateCredentials(
        { email: "oakwood@example.com", password: developmentPassword },
        deps,
      ),
    ).resolves.toBeNull();

    const invalidCustomer = dependencies(
      [customerRecord({ customerAccountId: "missing-customer" })],
    );
    await expect(
      authenticateCredentials(
        { email: "oakwood@example.com", password: developmentPassword },
        invalidCustomer,
      ),
    ).resolves.toBeNull();
  });

  it("rejects staff accounts incorrectly associated with a customer", async () => {
    const record = customerRecord({
      role: "STAFF",
      customerAccountId: "customer-1",
    });

    await expect(
      authenticateCredentials(
        { email: "staff@ballykeel.example", password: developmentPassword },
        dependencies([record]),
      ),
    ).resolves.toBeNull();
  });
});

describe("authorization and customer isolation", () => {
  const staff: AuthenticatedUser = {
    id: "staff-1",
    displayName: "Ballykeel Staff",
    role: "STAFF",
    customerAccountId: null,
  };
  const customer: AuthenticatedUser = {
    id: "user-customer-1",
    displayName: "Oakwood Garage",
    role: "CUSTOMER",
    customerAccountId: "customer-1",
  };

  it("allows staff only in staff routes and rejects customers and anonymous users", () => {
    expect(hasRole(staff, "STAFF")).toBe(true);
    expect(hasRole(customer, "STAFF")).toBe(false);
    expect(hasRole(null, "STAFF")).toBe(false);
    expect(hasRole(customer, "CUSTOMER")).toBe(true);
    expect(hasRole(staff, "CUSTOMER")).toBe(false);
  });

  it("loads only the account associated with authenticated identity", async () => {
    const findById = async (id: string) =>
      id === "customer-1"
        ? {
            id,
            businessName: "Oakwood Garage",
            priceLevel: "BRONZE" as const,
          }
        : null;

    await expect(findCurrentCustomerAccount(customer, findById)).resolves.toEqual({
      id: "customer-1",
      businessName: "Oakwood Garage",
      priceLevel: "BRONZE",
    });
    await expect(findCurrentCustomerAccount(staff, findById)).resolves.toBeNull();
  });

  it("rejects identities with no associated customer account", async () => {
    await expect(
      findCurrentCustomerAccount(
        { ...customer, customerAccountId: null },
        async () => null,
      ),
    ).resolves.toBeNull();
  });
});
