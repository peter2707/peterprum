import { NextResponse } from "next/server";

const OPENSKY_STATES_URL = "https://opensky-network.org/api/states/all";
const OPENSKY_TOKEN_URL = "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";

export async function GET() {
  const clientId = process.env.OPENSKY_CLIENT_ID;
  const clientSecret = process.env.OPENSKY_CLIENT_SECRET;
  let authorization: string | undefined;
  let refreshSeconds = 900;

  if (clientId && clientSecret) {
    try {
      const tokenResponse = await fetch(OPENSKY_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (tokenResponse.ok) {
        const token = await tokenResponse.json() as { access_token?: string };
        if (token.access_token) {
          authorization = `Bearer ${token.access_token}`;
          refreshSeconds = 120;
        }
      } else {
        console.error("[earth/flights] OpenSky token endpoint returned", tokenResponse.status);
      }
    } catch (error) {
      console.error("[earth/flights] OpenSky token request failed", error instanceof Error ? error.name : "unknown error");
    }
  }

  // Anonymous access is useful when optional credentials are missing or rejected.
  // It has a lower request allowance, so use the longer refresh interval.
  const requestStates = (auth?: string) => fetch(OPENSKY_STATES_URL, {
    headers: auth ? { Authorization: auth } : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });

  try {
    let response = await requestStates(authorization);
    if (!response.ok && authorization) {
      console.error("[earth/flights] Authenticated states request returned", response.status, "retrying anonymously");
      authorization = undefined;
      refreshSeconds = 900;
      response = await requestStates();
    }
    if (!response.ok) {
      console.error("[earth/flights] Anonymous states request returned", response.status);
      return NextResponse.json({ error: "Flight data is temporarily unavailable." }, { status: response.status === 429 ? 429 : 502 });
    }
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
    return NextResponse.json({ time: data.time ?? Math.floor(Date.now() / 1000), flights, refreshSeconds }, {
      headers: { "Cache-Control": `public, s-maxage=${refreshSeconds}, stale-while-revalidate=30` },
    });
  } catch (error) {
    console.error("[earth/flights] States request failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Could not reach the flight data service." }, { status: 502 });
  }
}
