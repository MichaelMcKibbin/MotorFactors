import Link from "next/link";

export default function StaffPage() {
  return (
    <section className="content-width page-section">
      <p className="eyebrow">Staff area</p>
      <h1>Staff dashboard</h1>
      <p className="section-intro">
        Staff tools will be added in a later development phase. No staff
        operations or customer data are available here yet.
      </p>
      <div className="card-grid">
        <Link className="placeholder-card" href="/staff/upload">
          <h2>Product upload</h2>
          <p>CSV product import is planned.</p>
        </Link>
        <Link className="placeholder-card" href="/staff/customers">
          <h2>Customer management</h2>
          <p>Customer account management is planned.</p>
        </Link>
      </div>
    </section>
  );
}
