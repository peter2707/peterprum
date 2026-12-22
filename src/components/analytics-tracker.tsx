"use client";

import { useEffect, useRef } from "react";
import { setTracking, track } from "@/lib/analytics/client";

export function AnalyticsTracker({ enabled, page, article, project }: { enabled: boolean; page: "desktop" | "about" | "projects" | "project" | "articles" | "article" | "education" | "experience" | "contact"; article?: string; project?: string }) {
  const last = useRef("");
  useEffect(() => {
    setTracking(enabled);
    const key = page + ":" + (article || project || "");
    if (enabled && last.current !== key) {
      last.current = key;
      track("PAGE_VIEW", page);
      if (article) track("ARTICLE_VIEW", article);
      if (project) track("PROJECT_VIEW", project);
    }
    return () => setTracking(false);
  }, [enabled, page, article, project]);
  return null;
}