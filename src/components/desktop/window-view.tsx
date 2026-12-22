"use client";

import { Rnd } from "react-rnd";
import { motion, useReducedMotion } from "framer-motion";
import { Minus, Square, Copy, X, Terminal } from "lucide-react";
import { desktopApps } from "./apps";
import { displayedRect, getWindowLabel, useWindowStore, type DesktopWindow } from "./window-store";

function HomeContent() {
  return (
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
  );
}

function WindowContent({ window }: { window: DesktopWindow }) {
  const close = useWindowStore((state) => state.close);
  const app = desktopApps.find((item) => item.id === window.id);
  if (window.id === "home") return <HomeContent />;
  if (!app) return null;
  const Icon = app.icon;
  return (
    <div className="welcome-content app-preview">
      <span className={`app-icon ${app.color}`}><Icon size={26} /></span>
      <p className="eyebrow">Application preview</p>
      <h1>{app.label}</h1>
      <p className="intro">This workspace will hold the {app.label.toLowerCase()} application.</p>
      <button className="return-button" onClick={() => close(window.id)}><X size={16} /> Close preview</button>
    </div>
  );
}

export function DesktopWindowView({ window: item }: { window: DesktopWindow }) {
  const { viewport, active, focus, close, minimize, setRect, setMode, toggleMaximize } = useWindowStore();
  const reducedMotion = useReducedMotion();
  const mobile = viewport.width <= 700;
  if (item.minimized) return null;
  const rect = mobile
    ? { x: 0, y: 0, width: viewport.width, height: Math.max(1, viewport.height - 70) }
    : displayedRect(item, viewport);
  const app = desktopApps.find((entry) => entry.id === item.id);
  const Icon = app?.icon ?? Terminal;
  return (
    <Rnd
      className={`managed-window ${active === item.id ? "focused" : ""}`}
      style={{ zIndex: item.z + 10 }}
      position={{ x: rect.x, y: rect.y }}
      size={{ width: rect.width, height: rect.height }}
      minWidth={Math.min(280, viewport.width)}
      minHeight={Math.min(220, Math.max(1, viewport.height - 82))}
      bounds="parent"
      dragHandleClassName="window-drag-handle"
      cancel=".window-controls"
      disableDragging={mobile || item.mode !== "normal"}
      enableResizing={!mobile && item.mode === "normal"}
      onMouseDown={() => focus(item.id)}
      onTouchStart={() => focus(item.id)}
      onDragStop={(_, data) => {
        if (data.x <= 12) setMode(item.id, "left");
        else if (data.x + rect.width >= viewport.width - 12) setMode(item.id, "right");
        else if (data.y <= 8) setMode(item.id, "maximized");
        else setRect(item.id, { ...rect, x: data.x, y: data.y });
      }}
      onResizeStop={(_, __, element, ___, position) => {
        setRect(item.id, { ...position, width: element.offsetWidth, height: element.offsetHeight });
      }}
    >
      <motion.section className="window-frame" onFocusCapture={() => focus(item.id)} aria-label={getWindowLabel(item.id)}
        initial={{ opacity: reducedMotion ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: .16 }}>
        <div className="window-bar window-drag-handle" onDoubleClick={() => !mobile && toggleMaximize(item.id)}>
          <span className="window-symbol"><Icon size={16} /></span>
          <span className="window-title">{getWindowLabel(item.id)}</span>
          <div className="window-controls" onDoubleClick={(event) => event.stopPropagation()}>
            <button aria-label={`Minimize ${getWindowLabel(item.id)}`} onClick={() => minimize(item.id)}><Minus size={15} /></button>
            {!mobile && <button aria-label={`${item.mode === "normal" ? "Maximize" : "Restore"} ${getWindowLabel(item.id)}`}
              onClick={() => item.mode === "normal" ? toggleMaximize(item.id) : setMode(item.id, "normal")}>
              {item.mode === "normal" ? <Square size={13} /> : <Copy size={13} />}
            </button>}
            <button className="close-control" aria-label={`Close ${getWindowLabel(item.id)}`} onClick={() => close(item.id)}><X size={15} /></button>
          </div>
        </div>
        <div className="window-body"><WindowContent window={item} /></div>
      </motion.section>
    </Rnd>
  );
}
