import { requireStaff } from "@/lib/auth/server";

export default async function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireStaff();
  return children;
}
