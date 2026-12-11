"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { credentialsSchema } from "@/lib/auth/credentials";

export interface LoginState {
  message?: string;
  emailError?: string;
  passwordError?: string;
}

export async function signInAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      message: "Check the sign-in details and try again.",
      emailError: parsed.error.issues.find((issue) => issue.path[0] === "email")
        ?.message,
      passwordError: parsed.error.issues.find(
        (issue) => issue.path[0] === "password",
      )?.message,
    };
  }

  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: "/auth/redirect",
    });
  } catch (error) {
    if (error instanceof AuthError && error.type === "CredentialsSignin") {
      return { message: "Invalid email address or password." };
    }

    throw error;
  }

  redirect("/auth/redirect");
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
