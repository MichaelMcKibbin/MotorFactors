import { z } from "zod";
import { isUserRole, type AuthenticatedUser } from "./types";

export const credentialsSchema = z.object({
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  password: z.string().min(1, "Enter your password."),
});

export interface CredentialRecord {
  id: string;
  displayName: string;
  passwordHash: string;
  role: unknown;
  customerAccountId: string | null;
}

export interface CredentialDependencies {
  findUserByEmail(email: string): Promise<CredentialRecord | null>;
  customerExists(customerAccountId: string): Promise<boolean>;
  verifyPassword(password: string, passwordHash: string): Promise<boolean>;
}

export async function authenticateCredentials(
  input: unknown,
  dependencies: CredentialDependencies,
): Promise<AuthenticatedUser | null> {
  const parsed = credentialsSchema.safeParse(input);
  if (!parsed.success) {
    return null;
  }

  const record = await dependencies.findUserByEmail(parsed.data.email);
  if (!record) {
    return null;
  }

  const passwordMatches = await dependencies.verifyPassword(
    parsed.data.password,
    record.passwordHash,
  );
  if (!passwordMatches || !isUserRole(record.role)) {
    return null;
  }

  if (
    (record.role === "STAFF" && record.customerAccountId !== null) ||
    (record.role === "CUSTOMER" &&
      (!record.customerAccountId ||
        !(await dependencies.customerExists(record.customerAccountId))))
  ) {
    return null;
  }

  return {
    id: record.id,
    displayName: record.displayName,
    role: record.role,
    customerAccountId: record.customerAccountId,
  };
}
