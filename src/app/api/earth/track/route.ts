import { NextResponse } from "next/server";

type TracePoint = [number, number, number, number | string | null, number | null, number | null, number?, ...unknown[]];
type TraceReply = { trace?: TracePoint[] };

export async function GET(request: Request) {
  const hex = new URL(request.url).searchParams.get("hex")?.trim().toLowerCase() ?? "";
  if (!/^[0-9a-f]{6}$/.test(hex)) return NextResponse.json({ points: [] }, { status: 400 });
  try {
    const response = await fetch(`https://adsb.lol/data/traces/${hex.slice(-2)}/trace_recent_${hex}.json`, {
      next: { revalidate: 30 }, signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return NextResponse.json({ points: [] }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
    const data = await response.json() as TraceReply;
    const trace = (data.trace ?? []).filter((point) => Number.isFinite(point[1]) && Number.isFinite(point[2]));
    let legStart = -1;
    for (let index = 0; index < trace.length; index++) if (typeof trace[index][6] === "number" && (trace[index][6]! & 2) !== 0) legStart = index;
    const activeLeg = legStart >= 0 ? trace.slice(legStart) : trace;
    // Keep the polyline responsive on long, position-dense traces while preserving both endpoints.
    const stride = Math.max(1, Math.ceil(activeLeg.length / 600));
    const sampled = activeLeg.filter((_, index) => index === 0 || index === activeLeg.length - 1 || index % stride === 0);
    const points = sampled.map((point) => ({
      latitude: point[1], longitude: point[2],
      altitude: typeof point[3] === "number" ? Math.max(0, point[3] * 0.3048) : 300,
    }));
    return NextResponse.json({ points, source: "adsb.lol", coverage: "today" }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch {
    return NextResponse.json({ points: [] }, { headers: { "Cache-Control": "public, s-maxage=15" } });
  }
}
