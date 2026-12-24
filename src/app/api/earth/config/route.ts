import { connection, NextResponse } from "next/server";

export async function GET() {
  await connection();
  const ionToken = process.env.CESIUM_ION_TOKEN ?? process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN ?? "";
  return NextResponse.json({ ionToken }, { headers: { "Cache-Control": "private, no-store" } });
}
