"use client";

import { useActionState } from "react";
import { disconnectSpotify, savePlaylist } from "../../integrations/actions";

export function IntegrationSettings({ configured, connected, playlist, status }: {
  configured: boolean; connected: boolean; playlist: string; status?: string;
}) {
  const [state, action, pending] = useActionState(savePlaylist, {});
  return <div className="cms-panel integration-settings">
    <h1>Integrations</h1><h2>Spotify</h2>
    <p>Connecting Spotify makes your currently playing track visible to portfolio visitors.</p>
    {status === "connected" && <p role="status">Spotify connected.</p>}
    {status && status !== "connected" && <p role="alert">Spotify connection failed. Check the configuration and try again.</p>}
    {!configured ? <p>Set the Spotify environment variables to enable connection. See the integration guide.</p>
      : <a className="cms-primary" href="/api/spotify/connect">{connected ? "Reconnect Spotify" : "Connect Spotify"}</a>}
    {connected && <form action={disconnectSpotify}><button type="submit">Disconnect Spotify</button></form>}
    <form action={action} className="admin-form">
      <label>Favourite playlist URL or ID<input name="playlist" defaultValue={playlist} placeholder="https://open.spotify.com/playlist/…" /></label>
      <button disabled={pending}>Save playlist</button>
      {state.error && <p role="alert">{state.error}</p>}{state.success && <p role="status">{state.success}</p>}
    </form>
  </div>;
}
