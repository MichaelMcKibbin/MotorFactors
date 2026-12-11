export default function StaffCustomersPage() {
  return (
    <section className="content-width page-section">
      <p className="eyebrow">Staff area</p>
      <h1>Customer management</h1>
      <p className="section-intro">
        Customer account management and price-level changes are not
        implemented. No account data or mutation controls are exposed here.
      </p>
      <div className="notice" role="status">
        Customer management will be available after staff authentication and
        server-side authorisation are implemented.
      </div>
    </section>
  );
}
