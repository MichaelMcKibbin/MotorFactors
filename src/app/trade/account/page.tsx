import { getCurrentCustomer } from "@/lib/auth/server";
import { getDiscountPercentage } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TradeAccountPage() {
  const customer = await getCurrentCustomer();

  return (
    <section className="content-width page-section">
      <p className="eyebrow">Trade customer area</p>
      <h1>My Account</h1>
      <p className="section-intro">Your current trade account information.</p>
      <dl className="account-details">
        <div>
          <dt>Business name</dt>
          <dd>{customer.businessName}</dd>
        </div>
        <div>
          <dt>Price level</dt>
          <dd>{customer.priceLevel}</dd>
        </div>
        <div>
          <dt>Discount</dt>
          <dd>{getDiscountPercentage(customer.priceLevel)}%</dd>
        </div>
      </dl>
    </section>
  );
}
