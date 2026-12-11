import { requireCustomer } from "@/lib/auth/server";

export default async function TradeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireCustomer();
  return children;
}
