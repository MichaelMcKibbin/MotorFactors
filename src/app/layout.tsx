import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ballykeel Motor Factors | Trade Customer Portal",
  description: "Trade customer portal for Ballykeel Motor Factors.",
};

const navigation = [
  { href: "/", label: "Home" },
  { href: "/staff", label: "Staff" },
  { href: "/trade", label: "Trade customers" },
  { href: "/login", label: "Sign in" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
