import type { Metadata } from "next";
import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ballykeel Motor Factors | Trade Customer Portal",
  description: "Trade customer portal for Ballykeel Motor Factors.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  const navigation = user?.role === "STAFF"
    ? [
        { href: "/staff", label: "Dashboard" },
        { href: "/staff/upload", label: "Upload Parts" },
        { href: "/staff/customers", label: "Manage Customers" },
      ]
    : user
      ? [
          { href: "/trade", label: "Dashboard" },
          { href: "/trade/search", label: "Search Parts" },
          { href: "/trade/account", label: "My Account" },
        ]
      : [
          { href: "/", label: "Home" },
          { href: "/login", label: "Sign in" },
        ];

  return (
    <html lang="en-IE">
      <body>
        <header className="site-header">
          <div className="site-header-inner">
            <Link className="brand" href="/">
              <span className="brand-name">Ballykeel Motor Factors</span>
              <span className="brand-subtitle">Trade Customer Portal</span>
            </Link>
            <nav aria-label="Main navigation" className="main-navigation">
              {navigation.map((item) => (
                <Link href={item.href} key={item.href}>
                  {item.label}
                </Link>
              ))}
              {user && (
                <>
                  <span className="signed-in-name">{user.displayName}</span>
                  <form action={signOutAction}>
                    <button className="navigation-button" type="submit">
                      Sign out
                    </button>
                  </form>
                </>
              )}
            </nav>
          </div>
        </header>
        <main className="main-content">{children}</main>
        <footer className="site-footer">
          <div className="content-width">
            Ballykeel Motor Factors · Trade Customer Portal
          </div>
        </footer>
      </body>
    </html>
  );
}
