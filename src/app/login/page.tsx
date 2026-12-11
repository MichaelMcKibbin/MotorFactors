import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";
import LoginForm from "./login-form";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "STAFF" ? "/staff" : "/trade");
  }

  return (
    <section className="content-width page-section narrow-section">
      <p className="eyebrow">Account access</p>
      <h1>Sign in</h1>
      <p className="section-intro">Sign in to access your trade account.</p>
      <LoginForm />
    </section>
  );
}
