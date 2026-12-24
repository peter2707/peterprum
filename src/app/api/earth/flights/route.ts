import { NextResponse } from "next/server";

const REFRESH_SECONDS = 120;

export async function GET() {
  try {
    // OpenSky blocks some cloud hosting networks. ADSB.lol serves live positions
    // from its open feed and works without exposing provider credentials.
    const response = await fetch("https://api.adsb.lol/v2/lat/12/lon/108/dist/250", {
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      console.error("[earth/flights] ADSB.lol request returned", response.status);
      return NextResponse.json({ error: "Flight data is temporarily unavailable." }, { status: response.status === 429 ? 429 : 502 });
    }
    const data = await response.json() as { now?: number; ac?: Array<Record<string, unknown>> };
    const flights = (data.ac ?? []).flatMap((aircraft) => {
      const longitude = aircraft.lon;
      const latitude = aircraft.lat;
      if (typeof longitude !== "number" || typeof latitude !== "number") return [];
      return [{
        icao24: String(aircraft.hex ?? ""), callsign: String(aircraft.flight ?? "").trim(),
        longitude, latitude,
        altitude: typeof aircraft.alt_geom === "number" ? aircraft.alt_geom * 0.3048 : typeof aircraft.alt_baro === "number" ? aircraft.alt_baro * 0.3048 : 0,
        heading: typeof aircraft.track === "number" ? aircraft.track : 0,
        velocity: typeof aircraft.gs === "number" ? aircraft.gs * 0.514444 : 0,
      }];
    });
    return NextResponse.json({ time: data.now ? Math.floor(data.now / 1000) : Math.floor(Date.now() / 1000), flights, refreshSeconds: REFRESH_SECONDS }, {
      headers: { "Cache-Control": `public, s-maxage=${REFRESH_SECONDS}, stale-while-revalidate=30` },
    });
  } catch (error) {
    console.error("[earth/flights] States request failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Could not reach the flight data service." }, { status: 502 });
  }
}
