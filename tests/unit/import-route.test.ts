import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  previewImport: vi.fn(),
  confirmImport: vi.fn(),
}));
vi.mock("@/lib/auth/server", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/import/server", () => ({
  previewImport: mocks.previewImport,
  confirmImport: mocks.confirmImport,
}));
import { POST } from "@/app/api/staff/import/route";
import { MAX_FILE_BYTES } from "@/lib/import/csv";

function request(action: string, origin = "http://localhost:3000") {
  const form = new FormData();
  form.append("action", action);
  form.append("file", new File(["part_number,description,list_price,stock\nA,Part,1,1"], "parts.csv", { type: "text/csv" }));
  form.append("token", "signed-preview");
  form.append("role", "STAFF");
  form.append("records", JSON.stringify([{ partNumber: "TAMPERED" }]));
  return new Request("http://localhost:3000/api/staff/import", {
    method: "POST",
    headers: { origin },
    body: form,
  });
}

describe("staff import route authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(["preview", "confirm"])("rejects anonymous %s requests", async (action) => {
    mocks.getCurrentUser.mockResolvedValue(null);
    expect((await POST(request(action))).status).toBe(403);
    expect(mocks.previewImport).not.toHaveBeenCalled();
    expect(mocks.confirmImport).not.toHaveBeenCalled();
  });

  it.each(["preview", "confirm"])("rejects customer %s requests even with a supplied STAFF role", async (action) => {
    mocks.getCurrentUser.mockResolvedValue({ id: "customer", role: "CUSTOMER" });
    expect((await POST(request(action))).status).toBe(403);
    expect(mocks.previewImport).not.toHaveBeenCalled();
    expect(mocks.confirmImport).not.toHaveBeenCalled();
  });

  it("allows staff preview and forwards original file rather than supplied records", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "staff", role: "STAFF" });
    mocks.previewImport.mockResolvedValue({ preview: {}, token: "token" });
    expect((await POST(request("preview"))).status).toBe(200);
    const [userId, filename, bytes] = mocks.previewImport.mock.calls[0];
    expect(userId).toBe("staff");
    expect(filename).toBe("parts.csv");
    expect(new TextDecoder().decode(bytes)).toContain("A,Part,1,1");
    expect(new TextDecoder().decode(bytes)).not.toContain("TAMPERED");
  });

  it("allows staff confirmation and passes only the original file and token", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "staff", role: "STAFF" });
    mocks.confirmImport.mockResolvedValue({ result: {} });
    expect((await POST(request("confirm"))).status).toBe(200);
    expect(mocks.confirmImport.mock.calls[0][0]).toBe("staff");
    expect(mocks.confirmImport.mock.calls[0][3]).toBe("signed-preview");
  });

  it("rejects cross-origin requests", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "staff", role: "STAFF" });
    expect((await POST(request("confirm", "https://other.example"))).status).toBe(403);
    expect(mocks.confirmImport).not.toHaveBeenCalled();
  });

  it("rejects oversized streamed bodies even with a misleading content length", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "staff", role: "STAFF" });
    const response = await POST(new Request("http://localhost:3000/api/staff/import", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-length": "1" },
      body: new Uint8Array(MAX_FILE_BYTES + 64 * 1024 + 1),
    }));
    expect(response.status).toBe(413);
    expect(mocks.previewImport).not.toHaveBeenCalled();
  });
});
