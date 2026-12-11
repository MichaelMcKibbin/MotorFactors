import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, users } from "@/db/schema";
import { authenticateCredentials } from "@/lib/auth/credentials";
import { isUserRole } from "@/lib/auth/types";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email address", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) =>
        authenticateCredentials(credentials, {
          findUserByEmail: async (email) => {
            const [user] = await db
              .select({
                id: users.id,
                displayName: users.displayName,
                passwordHash: users.passwordHash,
                role: users.role,
                customerAccountId: users.customerAccountId,
              })
              .from(users)
              .where(eq(users.email, email))
              .limit(1);

            return user ?? null;
          },
          customerExists: async (customerAccountId) => {
            const [customer] = await db
              .select({ id: customers.id })
              .from(customers)
              .where(eq(customers.id, customerAccountId))
              .limit(1);

            return Boolean(customer);
          },
          verifyPassword: compare,
        }),
    }),
  ],
  pages: {
    signIn: "/login",
  },
  secret: process.env.AUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
  callbacks: {
    jwt({ token, user }) {
      if (user && isUserRole(user.role)) {
        token.sub = user.id;
        token.role = user.role;
        token.customerAccountId = user.customerAccountId;
      }

      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub && isUserRole(token.role)) {
        session.user.id = token.sub;
        session.user.role = token.role;
        session.user.customerAccountId =
          typeof token.customerAccountId === "string"
            ? token.customerAccountId
            : null;
      }

      return session;
    },
  },
});
