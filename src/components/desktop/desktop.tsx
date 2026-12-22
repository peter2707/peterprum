"use client";

import { useEffect, useState } from "react";
import { Maximize, Minimize, Moon, Sun, SlidersHorizontal, Monitor, Terminal, House, X } from "lucide-react";
import { desktopApps, type DesktopApp } from "./apps";

type AppId = DesktopApp["id"];

function BrandMark() {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M8 30V10h14l8 7-8 7h-7v6H8Z" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M15 17h8M15 24v-7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function SystemPanel({ onHome }: { onHome: () => void }) {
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
    if (saved === "light" || saved === "dark") {
      document.documentElement.dataset.theme = saved;
      // The timer keeps initial server and client markup consistent.
      window.setTimeout(() => setTheme(saved), 0);
    }
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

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
      <button className="brand" onClick={onHome} aria-label="peter-port home">
        <span className="brand-mark"><BrandMark /></span>
        <span>peter-port</span>
      </button>
      <div className="panel-divider" />
      <span className="panel-workspace">Workspace</span>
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
  const [selected, setSelected] = useState<AppId | null>(null);
  const app = desktopApps.find((item) => item.id === selected);
  const AppIcon = app?.icon;

  return (
    <main className="desktop">
      <SystemPanel onHome={() => setSelected(null)} />
      <div className="desktop-surface">
        <aside className="shortcut-column" aria-label="Desktop shortcuts">
          <span className="section-label">Applications</span>
          {desktopApps.slice(0, 4).map(({ id, label, icon: Icon, color }) => (
            <button key={id} className={`shortcut ${selected === id ? "selected" : ""}`}
              onClick={() => setSelected(id)} aria-pressed={selected === id}>
              <span className={`app-icon ${color}`}><Icon size={24} strokeWidth={1.7} /></span>
              <span>{label}</span>
            </button>
          ))}
        </aside>

        <section className="welcome-window" aria-label={app ? app.label : "Welcome workspace"}>
          <div className="window-bar">
            <span className="window-symbol"><Terminal size={16} /></span>
            <span>{app ? app.label : "Workspace home"}</span>
            <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
          </div>
          {app && AppIcon ? (
            <div className="welcome-content app-preview">
              <span className={`app-icon ${app.color}`}><AppIcon size={26} /></span>
              <p className="eyebrow">Application preview</p>
              <h1>{app.label}</h1>
              <p className="intro">This workspace will hold the {app.label.toLowerCase()} application.</p>
              <button className="return-button" onClick={() => setSelected(null)}><House size={16} /> Back to home</button>
            </div>
          ) : (
            <div className="welcome-content">
              <p className="eyebrow"><span className="eyebrow-line" /> Personal portfolio</p>
              <h1>Peter Prum<span className="heading-period">.</span></h1>
              <p className="welcome-subtitle">Welcome to my workspace</p>
              <p className="intro">A desktop portfolio for exploring my projects, experience, and technical journey.</p>
              <div className="welcome-rule" />
              <div className="welcome-footer">
                <span><span className="status-dot" /> Workspace ready</span>
                <span className="workspace-index" aria-hidden="true">HOME / 01</span>
              </div>
            </div>
          )}
        </section>
        <div className="wallpaper-caption" aria-hidden="true">
          <span className="caption-line" />
          <span>Terrain / 01</span>
        </div>
        <nav className="desktop-dock" aria-label="Application dock">
          <button className={`dock-button ${selected === null ? "active" : ""}`} onClick={() => setSelected(null)} aria-label="Workspace home" title="Workspace home">
            <House size={21} />
          </button>
          <span className="dock-divider" />
          {desktopApps.map(({ id, label, icon: Icon, color }) => (
            <button key={id} className={`dock-button ${color} ${selected === id ? "active" : ""}`}
              onClick={() => setSelected(id)} aria-label={label} aria-pressed={selected === id} title={label}>
              <Icon size={21} strokeWidth={1.8} />
            </button>
          ))}
        </nav>
        <div className="desktop-version"><Monitor size={14} /> peter-port <span>v0.1</span></div>
      </div>
    </main>
  );
}
