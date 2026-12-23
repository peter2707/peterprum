import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdministrator } from "@/lib/auth/authorize";
import { spotifyConfig } from "@/lib/integrations/spotify";

export async function GET(request: Request) {
  const owner = await getAdministrator();
  if (owner?.role !== "OWNER") return NextResponse.redirect(new URL("/admin/login", request.url));
  const config = spotifyConfig();
  if (!config) return NextResponse.redirect(new URL("/admin/integrations?spotify=configuration", request.url));
  const state = randomBytes(32).toString("base64url");
  const url = new URL("https://accounts.spotify.com/authorize");
  url.search = new URLSearchParams({ client_id: config.id, response_type: "code", redirect_uri: config.redirect,
    scope: "user-read-currently-playing", state }).toString();
  const response = NextResponse.redirect(url);
  response.cookies.set("spotify_state", state, { httpOnly: true, secure: config.redirect.startsWith("https:"),
    sameSite: "lax", path: "/api/spotify", maxAge: 600 });
  return response;
}
