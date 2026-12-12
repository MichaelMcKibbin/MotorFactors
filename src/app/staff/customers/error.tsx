"use client";

export default function CustomerError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="content-width page-section">
      <h1>Manage Trade Customers</h1>
      <p role="alert">Customers could not be loaded. Please try again.</p>
      <button type="button" className="button button-primary" onClick={reset}>Try again</button>
    </section>
  );
}
