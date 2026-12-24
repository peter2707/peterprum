import { NextResponse } from "next/server";

export const revalidate = 0;

export async function GET() {
  try {
    const clientId = process.env.OPENSKY_CLIENT_ID;
    const clientSecret = process.env.OPENSKY_CLIENT_SECRET;
    const refreshSeconds = clientId && clientSecret ? 120 : 900;
    const headers: HeadersInit = {};
    if (clientId && clientSecret) {
      const tokenResponse = await fetch("https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token", {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
        cache: "no-store", signal: AbortSignal.timeout(10000),
      });
      if (!tokenResponse.ok) return NextResponse.json({ error: "Flight data authentication failed." }, { status: 502 });
      const token = await tokenResponse.json() as { access_token?: string };
      if (!token.access_token) return NextResponse.json({ error: "Flight data authentication failed." }, { status: 502 });
      headers.Authorization = `Bearer ${token.access_token}`;
    }
    const response = await fetch("https://opensky-network.org/api/states/all", {
      headers, next: { revalidate: refreshSeconds },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return NextResponse.json({ error: "Flight data is temporarily unavailable." }, { status: response.status === 429 ? 429 : 502 });
    const data = await response.json() as { time?: number; states?: unknown[][] };
    const flights = (data.states ?? []).flatMap((state) => {
      const longitude = state[5];
      const latitude = state[6];
      if (typeof longitude !== "number" || typeof latitude !== "number") return [];
      return [{
        icao24: String(state[0] ?? ""), callsign: String(state[1] ?? "").trim(),
        longitude, latitude, altitude: typeof state[7] === "number" ? state[7] : 0,
        heading: typeof state[10] === "number" ? state[10] : 0,
        velocity: typeof state[9] === "number" ? state[9] : 0,
      }];
    });
    return NextResponse.json({ time: data.time ?? Math.floor(Date.now() / 1000), flights, refreshSeconds }, { headers: { "Cache-Control": `public, s-maxage=${refreshSeconds}, stale-while-revalidate=30` } });
  } catch {
    return NextResponse.json({ error: "Could not reach the flight data service." }, { status: 502 });
  }
}
