import type { NextConfig } from "next";

const development = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (development ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://i.scdn.co https://*.cesium.com https://*.cesium.org https://*.openstreetmap.org",
  "font-src 'self' data:",
  "connect-src 'self' https://*.cesium.com https://*.cesium.org https://*.openstreetmap.org https://opensky-network.org https://celestrak.org" + (development ? " ws: wss:" : ""),
  "frame-src 'self' blob: https://*.public.blob.vercel-storage.com https://open.spotify.com https://i.scdn.co",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(development ? [] : ["upgrade-insecure-requests"]),
].join("; ");
const earthCsp = csp.includes("'unsafe-eval'")
  ? csp
  : csp.replace("script-src 'self' 'unsafe-inline'", "script-src 'self' 'unsafe-inline' 'unsafe-eval'");

const nextConfig: NextConfig = {
  async headers() {
    const headers = [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ...(development ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
    ];
    return [
      { source: "/:path*", headers },
      { source: "/earth", headers: [{ key: "Content-Security-Policy", value: earthCsp }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  ...(process.env.DOCKER_BUILD === "1" ? { output: "standalone" as const } : {}),
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
