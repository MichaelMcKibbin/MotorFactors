"use client";

export default function SearchError({ reset }: { reset: () => void }) {
  return (
    <section className="content-width page-section">
      <h1>Search Automotive Parts</h1>
      <p className="notice" role="alert">We couldn&apos;t complete your search at the moment. Please try again.</p>
      <button className="button button-primary" onClick={reset} type="button">Try again</button>
    </section>
  );
}
