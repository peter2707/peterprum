"use client";

import { AnalyticsTracker } from "@/components/analytics-tracker";


import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";
import { Maximize, Minimize, Moon, Sun, SlidersHorizontal, Monitor, House, X, Grid2X2 } from "lucide-react";
import { desktopApps } from "./apps";
import { useWindowStore, type WindowId } from "./window-store";
import { DesktopWindowView } from "./window-view";
import { ApplicationLauncher } from "./launcher";
import { usePublicContent } from "../virtual/content-context";



function BrandMark() {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M8 30V10h14l8 7-8 7h-7v6H8Z" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M15 17h8M15 24v-7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function SystemPanel({ onHome }: { onHome: () => void }) {
  const { content: { settings } } = usePublicContent();
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }));
      setDate(now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }));
    };
    const start = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    const saved = localStorage.getItem("peter-port-theme");
    const initialTheme = saved === "light" || saved === "dark" ? saved : settings.defaultTheme === "light" ? "light" : "dark";
    {
      document.documentElement.dataset.theme = initialTheme;
      // The timer keeps initial server and client markup consistent.
      window.setTimeout(() => setTheme(initialTheme), 0);
    }
    const onTheme = (event: Event) => { const value = (event as CustomEvent<string>).detail; if (value === "dark" || value === "light") setTheme(value); };
    window.addEventListener("peter-port-theme", onTheme);
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("peter-port-theme", onTheme);
      clearTimeout(start);
      clearInterval(timer);
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.removeEventListener("keydown", onKey);
    };
  }, [settings.defaultTheme]);

  function changeTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("peter-port-theme", next);
  }

  async function toggleFullscreen() {
    try {
      setFullscreenError("");
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenError("Fullscreen is unavailable in this browser.");
    }
  }

  return (
    <header className="system-panel">
      <button className="brand" onClick={onHome} aria-label={settings.name + " home"}>
        <span className="brand-mark"><BrandMark /></span>
        <span>{settings.name}</span>
      </button>
      <div className="panel-divider" />
      <Link className="panel-workspace" href="/about">Browse pages</Link>
      <div className="panel-clock" aria-label={date && time ? `${date}, ${time}` : "Local time"}>
        <span className="clock-date">{date || "Local time"}</span>
        <span className="clock-time">{time || "—:—"}</span>
      </div>
      <div className="panel-actions">
        <span className="desktop-indicator"><span className="status-dot" /> Desktop</span>
        <button className="panel-button" aria-label="Quick settings" aria-expanded={menuOpen}
          aria-controls="quick-settings" onClick={() => setMenuOpen(!menuOpen)}>
          <SlidersHorizontal size={18} />
        </button>
      </div>
      {menuOpen && (
        <div id="quick-settings" className="settings-popover">
          <div className="popover-heading">Quick settings
            <button className="icon-button" aria-label="Close settings" onClick={() => setMenuOpen(false)}><X size={16} /></button>
          </div>
          <button onClick={changeTheme}>
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            {theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          </button>
          <button onClick={toggleFullscreen}>
            {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
            {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          </button>
          {fullscreenError && <p role="status">{fullscreenError}</p>}
        </div>
      )}
    </header>
  );
}

export function Desktop() {
  const { content: { settings } } = usePublicContent();
  const surface = useRef<HTMLDivElement>(null);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const { windows, active, initialized, setViewport, setAllowed, open, focus, minimize, toggleMaximize, setMode } = useWindowStore(useShallow(state => ({
    windows: state.windows, active: state.active, initialized: state.initialized, setViewport: state.setViewport,
    setAllowed: state.setAllowed, open: state.open, focus: state.focus, minimize: state.minimize,
    toggleMaximize: state.toggleMaximize, setMode: state.setMode,
  })));

  useEffect(() => {
    setAllowed(desktopApps.filter((app) => settings.visibleApps.includes(app.id) && (app.id !== "contact" || settings.contactEnabled)).map((app) => app.id));
  }, [settings.visibleApps, settings.contactEnabled, setAllowed]);

  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const measure = () => setViewport({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [setViewport]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setLauncherOpen((value) => !value);
      }
      if (event.key === "Escape") setContextMenu(null);
      if (!active || launcherOpen) return;
      if (event.altKey && event.key.toLowerCase() === "m") {
        event.preventDefault();
        minimize(active);
      }
      if (event.altKey && event.key === "Enter") {
        event.preventDefault();
        toggleMaximize(active);
      }
      if ((event.ctrlKey || event.metaKey) && event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        setMode(active, event.key === "ArrowLeft" ? "left" : "right");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, launcherOpen, minimize, toggleMaximize, setMode]);

  function handleDock(id: WindowId) {
    const existing = windows.find((item) => item.id === id);
    if (existing && !existing.minimized && active === id) minimize(id);
    else if (existing) focus(id);
    else open(id);
  }

  return (
    <main id="main-content" tabIndex={-1} className="desktop">
      <AnalyticsTracker enabled={settings.analyticsEnabled} page="desktop" />
      <SystemPanel onHome={() => open("home")} />
      <div className="desktop-surface managed-surface" data-wallpaper={settings.wallpaper} ref={surface}
        onPointerDown={() => setContextMenu(null)}
        onContextMenu={(event) => {
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          const bounds = event.currentTarget.getBoundingClientRect();
          setContextMenu({ x: Math.max(0, Math.min(event.clientX - bounds.left, bounds.width - 200)),
            y: Math.max(0, Math.min(event.clientY - bounds.top, bounds.height - 110)) });
        }}>
        <aside className="shortcut-column" aria-label="Desktop shortcuts">
          <span className="section-label">Applications</span>
          {desktopApps.filter((app) => settings.shortcuts.includes(app.id) && settings.visibleApps.includes(app.id) && (app.id !== "contact" || settings.contactEnabled)).map(({ id, label, icon: Icon, color }) => (
            <button key={id} className={`shortcut ${active === id ? "selected" : ""}`}
              onClick={() => open(id)}>
              <span className={`app-icon ${color}`}><Icon size={24} strokeWidth={1.7} /></span>
              <span>{label}</span>
            </button>
          ))}
        </aside>

        {initialized && windows.map((item) => <DesktopWindowView key={item.id} window={item} />)}
        <div className="wallpaper-caption" aria-hidden="true"><span className="caption-line" /><span>Terrain / 01</span></div>
        <nav className="desktop-dock" aria-label="Application dock">
          <button className="dock-button launcher-button" onClick={() => setLauncherOpen(true)}
            aria-label="Open application launcher" title="Applications (Ctrl / ⌘ K)"><Grid2X2 size={21} /></button>
          <span className="dock-divider" />
          <button className={`dock-button ${active === "home" ? "active" : ""} ${windows.some((w) => w.id === "home") ? "running" : ""}`}
            onClick={() => handleDock("home")} aria-label="Workspace home" title="Workspace home"><House size={21} /></button>
          {desktopApps.filter((app) => settings.visibleApps.includes(app.id) && (app.id !== "contact" || settings.contactEnabled)).map(({ id, label, icon: Icon, color }) => (
            <button key={id} className={`dock-button ${color} ${active === id ? "active" : ""} ${windows.some((w) => w.id === id) ? "running" : ""}`}
              onClick={() => handleDock(id)} aria-label={label} title={label}>
              <Icon size={21} strokeWidth={1.8} />
            </button>
          ))}
        </nav>
        <div className="desktop-version"><Monitor size={14} /> {settings.name} <span>v0.1</span></div>
        {contextMenu && <div className="desktop-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }}>
          <button onClick={() => { setContextMenu(null); setLauncherOpen(true); }}>Applications</button>
          <button onClick={() => { setContextMenu(null); open("home"); }}>Workspace home</button>
        </div>}
      </div>
      {launcherOpen && <ApplicationLauncher onClose={() => setLauncherOpen(false)} />}
    </main>
  );
}