"use client";

import { useEffect } from "react";
import { setDocumentTheme } from "@/lib/theme";

export function ThemeSync() {
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== "peterprum-theme" && event.key !== null) return;
      const theme = event.newValue;
      if (theme === "light" || theme === "dark") setDocumentTheme(theme);
      else if (event.key === null || theme === null) setDocumentTheme("dark");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  return null;
}
