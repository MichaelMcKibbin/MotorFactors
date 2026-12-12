import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ getCurrentUser: vi.fn(), change: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/customer-management/server", () => ({ changeCustomerPriceLevel: mocks.change }));
import { POST } from "@/app/api/staff/customers/price-level/route";

function request(body: string, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/staff/customers/price-level", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body,
  });
}

describe("price-level update endpoint", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentUser.mockResolvedValue({ id: "staff", role: "STAFF" });
    mocks.change.mockResolvedValue({ status: "updated", businessName: "Garage", previousLevel: "BRONZE", newLevel: "GOLD" });
  });
  it.each([null, { id: "customer", role: "CUSTOMER" }, { id: "user", role: "OTHER" }])("rejects unauthorized users", async (user) => {
    mocks.getCurrentUser.mockResolvedValue(user);
    expect((await POST(request('{"role":"STAFF"}'))).status).toBe(403);
    expect(mocks.change).not.toHaveBeenCalled();
  });
  it("rejects cross-origin requests", async () => {
    expect((await POST(request("{}", "https://other.example"))).status).toBe(403);
    expect(mocks.change).not.toHaveBeenCalled();
  });
  it("rejects malformed or oversized requests", async () => {
    expect((await POST(request("{"))).status).toBe(400);
    expect((await POST(request("x".repeat(4097)))).status).toBe(413);
    expect(mocks.change).not.toHaveBeenCalled();
  });
  it.each([
    ["forbidden", 403], ["invalid", 400], ["not_found", 404], ["stale", 409], ["unchanged", 200],
  ])("returns an appropriate status for %s", async (status, code) => {
    mocks.change.mockResolvedValue({ status });
    expect((await POST(request("{}"))).status).toBe(code);
  });
  it("returns success only after the service commits", async () => {
    const response = await POST(request('{"customerId":"id","expectedLevel":"BRONZE","newLevel":"GOLD"}'));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "updated", newLevel: "GOLD" });
  });
  it("returns a safe error when the service fails", async () => {
    mocks.change.mockRejectedValue(new Error("private database detail"));
    const response = await POST(request("{}"));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("private database detail");
  });
});
