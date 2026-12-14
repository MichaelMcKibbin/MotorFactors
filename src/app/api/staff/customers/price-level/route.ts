import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { changeCustomerPriceLevel } from "@/lib/customer-management/server";

export const runtime = "nodejs";
const MAX_BYTES = 4096;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STAFF") {
    return NextResponse.json({ error: "Staff access is required." }, { status: 403 });
  }
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (!request.body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_BYTES) {
      await reader.cancel();
      return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    }
    chunks.push(value);
  }
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await new Blob(chunks.map((chunk) => Uint8Array.from(chunk))).arrayBuffer()));
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const result = await changeCustomerPriceLevel(input);
    switch (result.status) {
      case "forbidden": return NextResponse.json({ error: "Staff access is required." }, { status: 403 });
      case "invalid": return NextResponse.json({ error: "The customer or price level is invalid." }, { status: 400 });
      case "not_found": return NextResponse.json({ error: "The selected customer could not be found." }, { status: 404 });
      case "stale": return NextResponse.json({ error: "This customer's price level has changed. Please review the current account information." }, { status: 409 });
      case "unchanged": return NextResponse.json({ status: "unchanged" });
      case "updated": return NextResponse.json(result);
    }
  } catch (error) {
    console.error("Customer price-level update failed safely.", error instanceof Error ? error.name : "Unknown error");
    return NextResponse.json({ error: "The price level could not be updated. Please try again." }, { status: 500 });
  }
}
