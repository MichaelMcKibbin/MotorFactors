import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/db";
import { customers, users } from "@/db/schema";
import { findCurrentCustomerAccount } from "./customer-account";
import { hasRole, isUserRole, type AuthenticatedUser } from "./types";

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return null;
  }

  const [record] = await db
    .select({
      id: users.id,
      displayName: users.displayName,
      role: users.role,
      customerAccountId: users.customerAccountId,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!record || !isUserRole(record.role)) {
    return null;
  }

  const currentUser: AuthenticatedUser = {
    id: record.id,
    displayName: record.displayName,
    role: record.role,
    customerAccountId: record.customerAccountId,
  };

  if (record.role === "STAFF" && record.customerAccountId !== null) {
    return null;
  }

  if (record.role === "CUSTOMER") {
    if (!record.customerAccountId) {
      return null;
    }

    const [customer] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.id, record.customerAccountId))
      .limit(1);

    if (!customer) {
      return null;
    }
  }

  return currentUser;
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireStaff(): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (!hasRole(user, "STAFF")) {
    redirect("/trade");
  }

  return user;
}

export async function requireCustomer(): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (!hasRole(user, "CUSTOMER")) {
    redirect("/staff");
  }

  return user;
}

export async function getCurrentCustomer() {
  const user = await requireCustomer();
  const customer = await findCurrentCustomerAccount(user, async (id) => {
    const [account] = await db
      .select({
        id: customers.id,
        businessName: customers.businessName,
        priceLevel: customers.priceLevel,
      })
      .from(customers)
      .where(eq(customers.id, id))
      .limit(1);

    return account ?? null;
  });

  if (!customer) {
    redirect("/login");
  }

  return customer;
}
