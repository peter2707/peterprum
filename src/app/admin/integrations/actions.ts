"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { playlistId } from "@/lib/integrations/spotify";

type State = { error?: string; success?: string };
export async function savePlaylist(_state: State, form: FormData): Promise<State> {
  const owner = await requireOwner();
  const value = String(form.get("playlist") || "").trim();
  const id = value ? playlistId(value) : null;
  if (value && !id) return { error: "Enter a Spotify playlist URL or its 22-character ID." };
  try {
    await getDatabase().$transaction(async tx => {
      await tx.spotifyConnection.upsert({ where: { key: "primary" }, create: { key: "primary", playlistId: id }, update: { playlistId: id } });
      await tx.auditLog.create({ data: { administratorId: owner.id, action: "SPOTIFY_PLAYLIST_UPDATED", resource: "integration" } });
    });
  } catch { return { error: "Could not save the playlist." }; }
  revalidatePath("/admin/integrations");
  return { success: "Playlist saved." };
}
export async function disconnectSpotify() {
  const owner = await requireOwner();
  await getDatabase().$transaction(async tx => {
    await tx.spotifyConnection.updateMany({ where: { key: "primary" }, data: { refreshToken: null } });
    await tx.auditLog.create({ data: { administratorId: owner.id, action: "SPOTIFY_DISCONNECTED", resource: "integration" } });
  });
  revalidatePath("/admin/integrations");
}
