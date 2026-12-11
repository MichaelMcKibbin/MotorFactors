export default function TradeAccountPage() {
  return (
    <section className="content-width page-section">
      <p className="eyebrow">Trade customer area</p>
      <h1>Account information</h1>
      <p className="section-intro">
        Account details and assigned price level are not implemented. This page
        does not expose customer records.
      </p>
      <div className="notice" role="status">
        Account information will be available after customer authentication and
        server-side authorisation are implemented.
      </div>
    </section>
  );
}
