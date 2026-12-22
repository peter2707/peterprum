import { isSameOrigin } from "@/lib/security/origin";
import { monitored } from "@/lib/monitoring";
import { submitContact } from "@/lib/contact";

async function handlePost(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return Response.json({ message: "Expected JSON." }, { status: 415 });
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 16000) return Response.json({ message: "Invalid request size." }, { status: 413 });
  const origin = request.headers.get("origin");
  if (origin && !isSameOrigin(request)) return Response.json({ message: "Invalid origin." }, { status: 403 });
  try {
    const body: unknown = await request.json();
    const result = await submitContact(body, request.headers);
    return Response.json({ message: result.message }, { status: result.status });
  } catch {
    return Response.json({ message: "Unable to send your message right now." }, { status: 503 });
  }
}


export async function POST(request: Request) {
  return monitored("contact", () => handlePost(request));
}