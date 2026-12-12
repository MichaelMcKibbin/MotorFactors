import Link from "next/link";
import { requireStaff } from "@/lib/auth/server";

export default async function StaffPage() {
  const user = await requireStaff();

  return (
    <section className="content-width page-section">
      <p className="eyebrow">Staff area</p>
      <h1>Staff dashboard</h1>
      <p className="section-intro">Welcome, {user.displayName}.</p>
      <div className="card-grid">
        <Link className="placeholder-card" href="/staff/upload">
          <h2>Upload Parts</h2>
          <p>Preview and import product catalogue updates.</p>
        </Link>
        <Link className="placeholder-card" href="/staff/customers">
          <h2>Manage Customers</h2>
          <p>Find trade accounts and manage their price levels.</p>
        </Link>
      </div>
    </section>
  );
}
