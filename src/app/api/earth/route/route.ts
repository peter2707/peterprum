import { NextResponse } from "next/server";

type StandingAirport = { name?: string; iata?: string; icao?: string; location?: string; lat?: number; lon?: number };
type StandingRoute = { airline_code?: string; airport_codes?: string; _airport_codes_iata?: string; _airports?: StandingAirport[] };
type AirlineReply = { response?: Array<{ name?: string }> };
type Airport = { name: string; iata_code: string; icao_code: string; municipality: string; latitude?: number; longitude?: number };

export async function GET(request: Request) {
  const callsign = new URL(request.url).searchParams.get("callsign")?.trim().toUpperCase() ?? "";
  if (!/^[A-Z0-9]{2,12}$/.test(callsign)) return NextResponse.json({ route: null });
  try {
    const response = await fetch(`https://vrs-standing-data.adsb.lol/routes/${callsign.slice(0, 2)}/${callsign}.json`, {
      next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return NextResponse.json({ route: null }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
    const data = await response.json() as StandingRoute;
    const airports: Airport[] = (data._airports ?? []).map((airport) => ({
      name: airport.name ?? "Unknown airport", iata_code: airport.iata ?? "", icao_code: airport.icao ?? "",
      municipality: airport.location ?? "", latitude: airport.lat, longitude: airport.lon,
    }));
    let airline = "";
    if (data.airline_code) {
      try {
        const airlineResponse = await fetch(`https://api.adsbdb.com/v0/airline/${encodeURIComponent(data.airline_code)}`, {
          next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000),
        });
        if (airlineResponse.ok) airline = ((await airlineResponse.json()) as AirlineReply).response?.[0]?.name ?? "";
      } catch { /* Route and airport details remain useful without airline enrichment. */ }
    }
    return NextResponse.json({ route: airports.length >= 2 ? {
      airline, origin: airports[0], destination: airports[airports.length - 1], airports,
      airportCodes: data._airport_codes_iata || data.airport_codes || "",
    } : null }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" } });
  } catch (error) {
    console.error("[earth/route] Standing route lookup failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ route: null }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
  }
}
