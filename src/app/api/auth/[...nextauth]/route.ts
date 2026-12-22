import type { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { monitored } from "@/lib/monitoring";

export async function GET(request: NextRequest) {
  return monitored("auth", () => handlers.GET(request));
}
export async function POST(request: NextRequest) {
  return monitored("auth", () => handlers.POST(request));
}