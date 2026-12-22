import { afterEach, describe, expect, it, vi } from "vitest";
import { isSameOrigin } from "@/lib/security/origin";

function request(origin: string | undefined, host = "127.0.0.1:3113") {
  return new Request("http://localhost:3113/api/contact", {
    headers: { host, ...(origin ? { origin } : {}) },
  });
}
afterEach(() => vi.unstubAllEnvs());

describe("same-origin requests", () => {
  it("uses the incoming host for loopback requests", () => {
    vi.stubEnv("SITE_URL", "");
    expect(isSameOrigin(request("http://127.0.0.1:3113"))).toBe(true);
    expect(isSameOrigin(request("https://evil.example"))).toBe(false);
    expect(isSameOrigin(request(undefined))).toBe(false);
  });
  it("uses the configured HTTPS origin behind a proxy", () => {
    vi.stubEnv("SITE_URL", "https://portfolio.example");
    expect(isSameOrigin(request("https://portfolio.example", "portfolio.example"))).toBe(true);
    expect(isSameOrigin(request("http://portfolio.example", "portfolio.example"))).toBe(false);
  });
});