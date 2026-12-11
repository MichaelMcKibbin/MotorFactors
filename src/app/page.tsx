import Link from "next/link";

export default function HomePage() {
  return (
    <section className="hero content-width">
      <p className="eyebrow">Trade Customer Portal</p>
      <h1>Ballykeel Motor Factors</h1>
      <p className="hero-copy">
        Welcome to the Ballykeel Motor Factors Trade Portal. Trade customers can
        check automotive parts availability and view their account-specific
        pricing.
      </p>
      <Link className="button button-primary" href="/login">
        Sign in
      </Link>
    </section>
  );
}
