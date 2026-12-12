import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { MAX_FILE_BYTES } from "@/lib/import/csv";
import { confirmImport, previewImport } from "@/lib/import/server";

export const runtime = "nodejs";
const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 64 * 1024;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STAFF") {
    return NextResponse.json({ error: "Staff access is required." }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const contentLength = Number(request.headers.get("content-length"));
  if (contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "The file exceeds the 5 MiB limit." }, { status: 413 });
  }
  if (!request.body) return NextResponse.json({ error: "Select a CSV file." }, { status: 400 });

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_REQUEST_BYTES) {
      await reader.cancel();
      return NextResponse.json({ error: "The file exceeds the 5 MiB limit." }, { status: 413 });
    }
    chunks.push(value);
  }

  let form: FormData;
  try {
    const boundedRequest = new Request(request.url, {
      method: "POST",
      headers: { "content-type": request.headers.get("content-type") ?? "" },
      body: new Blob(chunks.map((chunk) => Uint8Array.from(chunk))),
    });
    form = await boundedRequest.formData();
  } catch {
    return NextResponse.json({ error: "The upload request is invalid." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File) || !file.name) {
    return NextResponse.json({ error: "Select a CSV file." }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "The file exceeds the 5 MiB limit." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const action = form.get("action");

  try {
    if (action === "preview") return NextResponse.json(await previewImport(user.id, file.name, bytes));
    const token = form.get("token");
    if (action === "confirm" && typeof token === "string" && token.length < 4096) {
      return NextResponse.json(await confirmImport(user.id, file.name, bytes, token));
    }
    return NextResponse.json({ error: "Invalid import request." }, { status: 400 });
  } catch (error) {
    console.error("CSV import request failed.", error instanceof Error ? error.name : "Unknown error");
    return NextResponse.json({ error: "The request could not be completed. No product changes have been saved." }, { status: 500 });
  }
}
