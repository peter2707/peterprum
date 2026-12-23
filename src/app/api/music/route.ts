import { getDatabase } from "@/lib/database";
import { decryptToken, encryptToken, spotifyConfig, spotifyId, spotifyToken } from "@/lib/integrations/spotify";
import { connection } from "next/server";
import { z } from "zod";

const playingSchema = z.object({
  is_playing: z.boolean(),
  currently_playing_type: z.string().optional(),
  item: z.object({
    id: z.string(), name: z.string(), artists: z.array(z.object({ name: z.string() })),
    album: z.object({ images: z.array(z.object({ url: z.string() })) }),
  }).nullable(),
});
async function fetchMusic() {
  let playlistId: string | null = null;
  try {
    const db = getDatabase();
    const connection = await db.spotifyConnection.findUnique({ where: { key: "primary" } });
    playlistId = connection?.playlistId && spotifyId.test(connection.playlistId) ? connection.playlistId : null;
    const config = spotifyConfig();
    if (!connection?.refreshToken || !config) return Response.json({ state: "idle", playlistId }, { headers: { "Cache-Control": "no-store" } });
    const token = await spotifyToken(config, { grant_type: "refresh_token", refresh_token: decryptToken(connection.refreshToken, config.key) });
    if (token.refresh_token) {
      await db.spotifyConnection.updateMany({ where: { key: "primary", refreshToken: connection.refreshToken },
        data: { refreshToken: encryptToken(token.refresh_token, config.key) } });
    }
    const response = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: { Authorization: "Bearer " + token.access_token }, cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    const headers = { "Cache-Control": "public, s-maxage=20, stale-while-revalidate=10" };
    if (response.status === 204) return Response.json({ state: "idle", playlistId }, { headers });
    if (!response.ok) throw new Error("Spotify unavailable");
    const raw = await response.json();
    if (raw?.currently_playing_type && raw.currently_playing_type !== "track")
      return Response.json({ state: "idle", playlistId }, { headers });
    const data = playingSchema.parse(raw);
    if (!data.is_playing || !data.item || (data.currently_playing_type && data.currently_playing_type !== "track") || !spotifyId.test(data.item.id))
      return Response.json({ state: "idle", playlistId }, { headers });
    const artwork = data.item.album.images.find(image => {
      try { const url = new URL(image.url); return url.protocol === "https:" && url.hostname === "i.scdn.co"; } catch { return false; }
    })?.url ?? null;
    return Response.json({ state: "playing", playlistId, track: { title: data.item.name,
      artist: data.item.artists.map(artist => artist.name).join(", "), artwork,
      url: "https://open.spotify.com/track/" + data.item.id } }, { headers });
  } catch { return Response.json({ state: "unavailable", playlistId }, { headers: { "Cache-Control": "no-store" } }); }
}

let cached: { expires: number; response: Promise<Response> } | undefined;
export async function GET() {
  await connection();
  if (!cached || cached.expires < Date.now()) {
    cached = { expires: Date.now() + 20000, response: fetchMusic() };
  }
  return (await cached.response).clone();
}
