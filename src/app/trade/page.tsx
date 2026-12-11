import Link from "next/link";
import { getCurrentCustomer } from "@/lib/auth/server";

export default async function TradePage() {
  const customer = await getCurrentCustomer();

  return (
    <section className="content-width page-section">
      <p className="eyebrow">Trade customer area</p>
      <h1>Trade dashboard</h1>
      <p className="section-intro">Welcome, {customer.businessName}.</p>
      <div className="card-grid">
        <Link className="placeholder-card" href="/trade/search">
          <h2>Search Parts</h2>
          <p>Search and availability checks are planned.</p>
        </Link>
        <Link className="placeholder-card" href="/trade/account">
          <h2>My Account</h2>
          <p>Account details and price level are planned.</p>
        </Link>
      </div>
    </section>
  );
}
