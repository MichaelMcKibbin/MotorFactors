import type { AuthenticatedUser } from "./types";

export interface CustomerAccountSummary {
  id: string;
  businessName: string;
  priceLevel: "BRONZE" | "SILVER" | "GOLD";
}

export async function findCurrentCustomerAccount(
  user: AuthenticatedUser,
  findById: (customerAccountId: string) => Promise<CustomerAccountSummary | null>,
): Promise<CustomerAccountSummary | null> {
  if (user.role !== "CUSTOMER" || !user.customerAccountId) {
    return null;
  }

  return findById(user.customerAccountId);
}
