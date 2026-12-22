"use client";

import { useEffect, useRef } from "react";
import { setTracking, track } from "@/lib/analytics/client";

export function AnalyticsTracker({ enabled, page, article }: { enabled: boolean; page: "desktop" | "articles" | "article"; article?: string }) {
  const last = useRef("");
  useEffect(() => {
    setTracking(enabled);
    const key = page + ":" + (article || "");
    if (enabled && last.current !== key) {
      last.current = key;
      track("PAGE_VIEW", page);
      if (article) track("ARTICLE_VIEW", article);
    }
    return () => setTracking(false);
  }, [enabled, page, article]);
  return null;
}