"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, currentTheme, type Theme } from "@/lib/theme";

export function AdminThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    const sync = () => setTheme(currentTheme());
    sync();
    window.addEventListener("peterprum-theme", sync);
    return () => window.removeEventListener("peterprum-theme", sync);
  }, []);
  return <button type="button" className="admin-theme-toggle"
    aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    onClick={() => applyTheme(theme === "dark" ? "light" : "dark")}>
    {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
  </button>;
}
