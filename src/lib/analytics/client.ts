"use client";

import type { ClientKind } from "./events";

let enabled = false;
let pending: Promise<unknown> = Promise.resolve();
export function setTracking(value: boolean) { enabled = value; }
export function track(kind: ClientKind, subject?: string) {
  if (!enabled || typeof window === "undefined" || navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  const device = window.innerWidth < 700 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop";
  let referrerHost: string | undefined;
  if (kind === "PAGE_VIEW" && document.referrer) {
    try { const url = new URL(document.referrer); if (url.hostname !== location.hostname) referrerHost = url.hostname; } catch { /* Ignore invalid referrers. */ }
  }
  pending = pending.then(() => {
    if (!enabled) return;
    return fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, subject, device, referrerHost }), keepalive: true });
  }).catch(() => {});
}