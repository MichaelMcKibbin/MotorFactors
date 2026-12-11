import Link from "next/link";

export default function TradePage() {
  return (
    <section className="content-width page-section">
      <p className="eyebrow">Trade customer area</p>
      <h1>Trade dashboard</h1>
      <p className="section-intro">
        Trade customer tools are planned. This placeholder does not show
        product, account or pricing data.
      </p>
      <div className="card-grid">
        <Link className="placeholder-card" href="/trade/search">
          <h2>Part search</h2>
          <p>Search and availability checks are planned.</p>
        </Link>
        <Link className="placeholder-card" href="/trade/account">
          <h2>Account information</h2>
          <p>Account details and price level are planned.</p>
        </Link>
      </div>
    </section>
  );
}
