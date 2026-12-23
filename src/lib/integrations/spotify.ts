import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { z } from "zod";

export const spotifyId = /^[A-Za-z0-9]{22}$/;
export function playlistId(input: string): string | null {
  const value = input.trim();
  if (spotifyId.test(value)) return value;
  try {
    const url = new URL(value);
    const match = url.pathname.match(/^\/playlist\/([A-Za-z0-9]{22})\/?$/);
    return url.protocol === "https:" && url.hostname === "open.spotify.com" && !url.port && !url.username && !url.password ? match?.[1] ?? null : null;
  } catch { return null; }
}
export function spotifyConfig() {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_TOKEN_KEY: key, SPOTIFY_REDIRECT_URI: redirect } = process.env;
  if (!id || !secret || !key || key.length < 32 || !redirect) return null;
  try {
    const url = new URL(redirect);
    if (url.pathname !== "/api/spotify/callback" || url.search || url.hash || url.username || url.password ||
      !(url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "127.0.0.1"))) return null;
    return { id, secret, key, redirect: url.toString() };
  } catch { return null; }
}
function encryptionKey(key: string) { return createHash("sha256").update(key).digest(); }
export function encryptToken(token: string, key: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(key), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString("base64url")).join(".");
}
export function decryptToken(token: string, key: string) {
  const [iv, tag, data] = token.split(".").map(part => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(key), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
const tokenSchema = z.object({ access_token: z.string().min(1), refresh_token: z.string().min(1).optional() });
export async function spotifyToken(config: NonNullable<ReturnType<typeof spotifyConfig>>, params: Record<string, string>) {
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST", headers: { Authorization: "Basic " + Buffer.from(config.id + ":" + config.secret).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params), cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Spotify authorization failed.");
  return tokenSchema.parse(await response.json());
}
