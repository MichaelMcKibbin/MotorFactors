import Link from "next/link";
import { formatPriceEUR } from "@/lib/pricing";
import { searchProducts } from "@/lib/search/server";
import { MAX_PAGE, PAGE_SIZE } from "@/lib/search/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TradeSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = await searchProducts(params);
  const term = typeof params.q === "string" ? params.q : "";
  const results = "results" in search ? search.results : undefined;
  const pages = results ? Math.ceil(results.total / PAGE_SIZE) : 0;
  const pageLink = (page: number) => `/trade/search?${new URLSearchParams({ q: results?.q ?? "", page: String(page) })}`;

  return (
    <section className="content-width page-section">
      <p className="eyebrow">Trade customer area</p>
      <h1>Search Automotive Parts</h1>
      <p className="section-intro">
        Search by part number or product description to view your current trade price and stock availability.
      </p>
      <p>{search.context.businessName} — {search.context.priceLevel} Trade Account</p>
      <form action="/trade/search" method="get" className="form-card search-form">
        <label htmlFor="q">Part number or description</label>
        <input id="q" name="q" type="search" defaultValue={term}
          maxLength={100} placeholder="Enter a part number or description..." />
        <div className="search-actions">
          <button className="button button-primary" type="submit">Search</button>
          <Link href="/trade/search">Clear search</Link>
        </div>
      </form>
      {"error" in search && <p className="notice" role="alert">{search.error}</p>}
      {"initial" in search && <p>Enter a part number, vehicle model or product description to find matching products.</p>}
      {results && (
        <section aria-label="Search results">
          <p>{results.total} {results.total === 1 ? "product" : "products"} found for &quot;{results.q}&quot;.</p>
          {results.total === 0 ? (
            <p>No matching products were found. Try a different part number or a shorter product description.</p>
          ) : results.products.length === 0 ? (
            <p>This page has no results. Return to an earlier page.</p>
          ) : (
            <div className="import-table-wrap">
              <table className="import-table">
                <thead><tr><th>Part number</th><th>Description</th><th>Your trade price (ex. VAT)</th><th>Availability</th></tr></thead>
                <tbody>{results.products.map((part) => (
                  <tr key={part.partNumber}>
                    <td>{part.partNumber}</td><td>{part.description}</td>
                    <td>{formatPriceEUR(part.tradePriceCents)}</td><td>{part.inStock ? "In stock" : "Out of stock"}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {pages > 0 && (
            <nav aria-label="Search result pages" className="search-actions">
              {results.page > 1 && <Link href={pageLink(Math.min(results.page - 1, pages))}>Previous</Link>}
              <span>Page {results.page} of {pages}</span>
              {results.page < pages && results.page < MAX_PAGE && <Link href={pageLink(results.page + 1)}>Next</Link>}
            </nav>
          )}
          {pages > MAX_PAGE && <p>Only the first {MAX_PAGE.toLocaleString()} pages are available. Refine your search to see other products.</p>}
        </section>
      )}
    </section>
  );
}
