"use client";

import { memo, useEffect, useRef, type KeyboardEvent } from "react";
import { Rnd } from "react-rnd";
import { Minus, Square, Copy, X, Terminal, Pencil } from "lucide-react";
import { desktopApps } from "./apps";
import dynamic from "next/dynamic";
import { useShallow } from "zustand/react/shallow";

const PortfolioApp = dynamic(() => import("../portfolio/portfolio-app").then(module => module.PortfolioApp), {
  loading: () => <p role="status">Loading application…</p>,
});
import { usePublicContent } from "../virtual/content-context";
import { displayedRect, getWindowLabel, useWindowStore, type DesktopWindow } from "./window-store";

function HomeContent() {
  const { content } = usePublicContent();
  return (
    <div className="welcome-content">
      <p className="eyebrow"><span className="eyebrow-line" /> Personal portfolio</p>
      <h1>{content.profile.name}<span className="heading-period">.</span></h1>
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

const AppearanceApp = dynamic(() => import("./appearance-app").then(module => module.AppearanceApp));

function WindowContent({ window }: { window: DesktopWindow }) {
  return window.id === "appearance" ? <AppearanceApp /> : window.id === "home" ? <HomeContent /> : <PortfolioApp id={window.id} />;
}

export const DesktopWindowView = memo(function DesktopWindowView({ window: item }: { window: DesktopWindow }) {
  const { viewport, focused, focus, close, minimize, setRect, setMode, toggleMaximize } = useWindowStore(useShallow(state => ({
    viewport: state.viewport, focused: state.active === item.id, focus: state.focus, close: state.close, minimize: state.minimize,
    setRect: state.setRect, setMode: state.setMode, toggleMaximize: state.toggleMaximize,
  })));
  const titlebar = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  const previousMode = useRef(item.mode);
  useEffect(() => {
    if (previousMode.current === item.mode) return;
    previousMode.current = item.mode;
    if (document.documentElement.dataset.windowAnimations === "false"
      || globalThis.window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = frame.current?.animate([
      { transform: "scale(.97)", opacity: .8 }, { transform: "scale(1)", opacity: 1 },
    ], { duration: 180, easing: "ease-out" });
    return () => animation?.cancel();
  }, [item.mode]);
  useEffect(() => {
    if (!item.minimized && item.id !== "home" && document.activeElement?.matches(":focus-visible")) titlebar.current?.focus();
  }, [item.id, item.minimized]);
  const mobile = viewport.width <= 700;
  const rect = mobile
    ? { x: 0, y: 0, width: viewport.width, height: Math.max(1, viewport.height - 70) }
    : displayedRect(item, viewport);
  const app = desktopApps.find((entry) => entry.id === item.id);
  const Icon = item.id === "appearance" ? Pencil : app?.icon ?? Terminal;
  function handleTitleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || mobile || item.mode !== "normal" || event.altKey || event.ctrlKey || event.metaKey) return;
    const delta: Record<string, [number, number]> = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    const movement = delta[event.key];
    if (!movement) return;
    event.preventDefault();
    const [x, y] = movement;
    setRect(item.id, event.shiftKey ? { ...rect, width: rect.width + x, height: rect.height + y } : { ...rect, x: rect.x + x, y: rect.y + y });
  }
  return (
    <Rnd
      className={`managed-window ${focused ? "focused" : ""}`}
      style={{ zIndex: item.z + 10, display: item.minimized ? "none" : undefined }}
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
      <section ref={frame} data-window-id={item.id} className="window-frame" onFocusCapture={() => focus(item.id)} aria-label={getWindowLabel(item.id)}>
        <div ref={titlebar} className="window-bar window-drag-handle" tabIndex={0} role="group"
          aria-label={getWindowLabel(item.id) + " window controls"} aria-describedby={"window-help-" + item.id}
          onKeyDown={handleTitleKey} onDoubleClick={() => !mobile && toggleMaximize(item.id)}>
          <span className="window-symbol"><Icon size={16} /></span>
          <span className="window-title">{getWindowLabel(item.id)}</span>
          <div className="window-controls" onDoubleClick={(event) => event.stopPropagation()}>
            <button className="traffic-minimize" aria-label={`Minimize ${getWindowLabel(item.id)}`} onClick={() => minimize(item.id)}><Minus size={15} /></button>
            {!mobile && <button className="traffic-maximize" aria-label={`${item.mode === "normal" ? "Maximize" : "Restore"} ${getWindowLabel(item.id)}`}
              onClick={() => item.mode === "normal" ? toggleMaximize(item.id) : setMode(item.id, "normal")}>
              {item.mode === "normal" ? <Square size={13} /> : <Copy size={13} />}
            </button>}
            <button className="close-control traffic-close" aria-label={`Close ${getWindowLabel(item.id)}`} onClick={() => close(item.id)}><X size={15} /></button>
          </div>
        </div>
        <span className="sr-only" id={"window-help-" + item.id}>Use arrow keys to move the window. Hold Shift with arrow keys to resize.</span>
        <div className="window-body"><WindowContent window={item} /></div>
      </section>
    </Rnd>
  );
});
