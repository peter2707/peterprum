"use client";

import { track } from "@/lib/analytics/client";

export function SocialLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} onClick={() => track("SOCIAL_CLICK")}>{children}</a>;
}