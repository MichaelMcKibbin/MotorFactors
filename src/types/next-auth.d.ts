import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/lib/auth/types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      customerAccountId: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role: UserRole;
    customerAccountId: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: UserRole;
    customerAccountId?: string | null;
  }
}
