import { NextResponse } from "next/server";

export const revalidate = 3600;

export async function GET() {
  try {
    const response = await fetch("https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle", {
      next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return NextResponse.json({ error: "Satellite data is temporarily unavailable." }, { status: 502 });
    const lines = (await response.text()).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const satellites = [];
    for (let i = 0; i < lines.length - 2; i += 3) {
      if (lines[i + 1].startsWith("1 ") && lines[i + 2].startsWith("2 ")) satellites.push({ name: lines[i], tle1: lines[i + 1], tle2: lines[i + 2] });
    }
    return NextResponse.json({ satellites }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ error: "Could not reach the satellite data service." }, { status: 502 });
  }
}
