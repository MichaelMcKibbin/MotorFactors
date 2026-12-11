export type UserRole = "STAFF" | "CUSTOMER";

export interface AuthenticatedUser {
  id: string;
  displayName: string;
  role: UserRole;
  customerAccountId: string | null;
}

export function isUserRole(role: unknown): role is UserRole {
  return role === "STAFF" || role === "CUSTOMER";
}

export function hasRole(
  user: AuthenticatedUser | null,
  role: UserRole,
): user is AuthenticatedUser {
  return user?.role === role;
}
