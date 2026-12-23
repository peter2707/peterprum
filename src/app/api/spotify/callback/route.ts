import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAdministrator } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { encryptToken, spotifyConfig, spotifyToken } from "@/lib/integrations/spotify";

export async function GET(request: Request) {
  const config = spotifyConfig();
  const origin = config ? new URL(config.redirect).origin : new URL(request.url).origin;
  const finish = (status: string) => {
    const response = NextResponse.redirect(new URL("/admin/integrations?spotify=" + status, origin));
    response.cookies.set("spotify_state", "", { path: "/api/spotify", maxAge: 0, httpOnly: true, sameSite: "lax" });
    return response;
  };
  const owner = await getAdministrator();
  if (owner?.role !== "OWNER" || !config) return finish("error");
  const params = new URL(request.url).searchParams;
  const state = params.get("state") || "";
  const expected = (await cookies()).get("spotify_state")?.value || "";
  const code = params.get("code");
  if (!code || !/^[A-Za-z0-9_-]{43}$/.test(state) || !/^[A-Za-z0-9_-]{43}$/.test(expected) ||
    !timingSafeEqual(Buffer.from(state), Buffer.from(expected))) return finish("error");
  try {
    const token = await spotifyToken(config, { grant_type: "authorization_code", code, redirect_uri: config.redirect });
    if (!token.refresh_token) return finish("error");
    const refreshToken = encryptToken(token.refresh_token, config.key);
    await getDatabase().$transaction(async tx => {
      await tx.spotifyConnection.upsert({ where: { key: "primary" }, create: { key: "primary", refreshToken }, update: { refreshToken } });
      await tx.auditLog.create({ data: { administratorId: owner.id, action: "SPOTIFY_CONNECTED", resource: "integration" } });
    });
    return finish("connected");
  } catch { return finish("error"); }
}
