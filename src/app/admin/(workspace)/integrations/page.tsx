import { requireOwner } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { spotifyConfig } from "@/lib/integrations/spotify";
import { IntegrationSettings } from "./settings";

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ spotify?: string }> }) {
  await requireOwner();
  const connection = await getDatabase().spotifyConnection.findUnique({ where: { key: "primary" } });
  return <IntegrationSettings configured={Boolean(spotifyConfig())} connected={Boolean(connection?.refreshToken)}
    playlist={connection?.playlistId || ""} status={(await searchParams).spotify} />;
}
