import { isSameOrigin } from "@/lib/security/origin";
import { NextResponse } from "next/server";
import { collectEvent } from "@/lib/analytics/server";
import { monitored } from "@/lib/monitoring";

export async function POST(request: Request) {
  return monitored("analytics", async () => {
    if (!isSameOrigin(request)) return new Response(null, { status: 403 });
    const length = Number(request.headers.get("content-length"));
    if (!length || length > 1500 || !request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 400 });
    try {
      const token = request.headers.get("cookie")?.split(";").map(s => s.trim()).find(s => s.startsWith("pp-visitor="))?.slice(11);
      const result = await collectEvent(await request.json(), request.headers, token);
      const response = new NextResponse(null, { status: result.status });
      if ("token" in result && result.token) response.cookies.set("pp-visitor", result.token, {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 86400,
      });
      return response;
    } catch { return new Response(null, { status: 503 }); }
  });
}