import { requireStaff } from "@/lib/auth/server";
import ImportForm from "./import-form";

export default async function StaffUploadPage() {
  await requireStaff();
  return (
    <section className="content-width page-section">
      <p className="eyebrow">Staff area</p>
      <h1>Import Product Catalogue</h1>
      <p className="section-intro">
        Upload a CSV file to add new products or update existing product descriptions,
        prices and stock quantities. Review the proposed changes before applying them.
      </p>
      <ImportForm />
    </section>
  );
}
