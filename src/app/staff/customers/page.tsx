import Link from "next/link";
import { requireStaff } from "@/lib/auth/server";
import { listCustomers, listPriceLevelHistory } from "@/lib/customer-management/server";
import { priceLevel } from "@/db/schema";
import { getDiscountPercentage } from "@/lib/pricing";
import { MAX_PAGE } from "@/lib/search/validation";
import PriceLevelForm from "./price-level-form";
import CustomerMessages from "./customer-messages";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function StaffCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff();
  const params = await searchParams;
  const listing = await listCustomers(params);
  const history = await listPriceLevelHistory();
  const results = "results" in listing ? listing.results : undefined;
  const options = priceLevel.enumValues.map((level) => ({ level, discount: getDiscountPercentage(level) }));
  const pageLink = (page: number) => `/staff/customers?${new URLSearchParams({
    q: results?.q ?? "", level: results?.level ?? "ALL", page: String(page),
  })}`;

  return (
    <section className="content-width page-section">
      <p className="eyebrow">Staff area</p>
      <h1>Manage Trade Customers</h1>
      <p className="section-intro">View trade customer accounts and manage their assigned price levels. Changes apply to the customer&apos;s subsequent product searches.</p>
      <form action="/staff/customers" method="get" className="form-card search-form">
        <label htmlFor="customer-q">Business name</label>
        <input id="customer-q" name="q" type="search" maxLength={100}
          defaultValue={typeof params.q === "string" ? params.q : ""} />
        <label htmlFor="customer-level">Price level</label>
        <select id="customer-level" name="level" defaultValue={results?.level ?? "ALL"}>
          <option value="ALL">All price levels</option>
          {options.map(({ level }) => <option key={level} value={level}>{level}</option>)}
        </select>
        <div className="search-actions">
          <button type="submit" className="button button-primary">Search</button>
          <Link href="/staff/customers">Clear filters</Link>
        </div>
      </form>
      {"error" in listing && <p className="notice" role="alert">{listing.error}</p>}
      <CustomerMessages>{results && (
        <section aria-label="Customer results">
          <p>{results.total} {results.total === 1 ? "customer" : "customers"} found.</p>
          {results.total === 0 ? <p>No customers match your search criteria.</p> : (
            <div className="import-table-wrap">
              <table className="import-table">
                <thead><tr><th>Business name</th><th>Price level</th><th>Discount</th><th>Last modified</th><th>Actions</th></tr></thead>
                <tbody>{results.customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.businessName}</td>
                    <td>{customer.priceLevel}</td>
                    <td>{getDiscountPercentage(customer.priceLevel)}%</td>
                    <td><time dateTime={customer.updatedAt.toISOString()}>{customer.updatedAt.toISOString().slice(0, 10)} UTC</time></td>
                    <td><PriceLevelForm customer={{ id: customer.id, businessName: customer.businessName, priceLevel: customer.priceLevel, version: customer.version }} options={options} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {results.pages > 0 && (
            <nav aria-label="Customer result pages" className="search-actions">
              {results.page > 1 && <Link href={pageLink(results.page - 1)}>Previous</Link>}
              <span>Page {results.page} of {results.pages}</span>
              {results.page < results.pages && results.page < MAX_PAGE && <Link href={pageLink(results.page + 1)}>Next</Link>}
            </nav>
          )}
          {results.pages > MAX_PAGE && <p>Only the first {MAX_PAGE.toLocaleString()} pages are available. Refine your search.</p>}
        </section>
      )}</CustomerMessages>
      <section aria-labelledby="history-heading">
        <h2 id="history-heading">Recent Price-Level History</h2>
        {history.length === 0 ? <p>No price-level changes have been recorded.</p> : (
          <div className="import-table-wrap">
            <table className="import-table">
              <thead><tr><th>Customer</th><th>Previous</th><th>New</th><th>Staff</th><th>Changed (UTC)</th></tr></thead>
              <tbody>{history.map((event) => (
                <tr key={event.id}><td>{event.businessName}</td><td>{event.previousLevel}</td>
                  <td>{event.newLevel}</td><td>{event.staffName}</td>
                  <td><time dateTime={event.changedAt.toISOString()}>{event.changedAt.toISOString().replace("T", " ").slice(0, 19)}</time></td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
