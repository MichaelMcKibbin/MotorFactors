import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";

export default async function AuthenticationRedirectPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  redirect(user.role === "STAFF" ? "/staff" : "/trade");
}
