import { track } from "@/lib/analytics/client";
import { create } from "zustand";
import { desktopApps, type DesktopApp } from "./apps";

export type WindowId = "home" | "appearance" | DesktopApp["id"];
export type Rect = { x: number; y: number; width: number; height: number };
type Mode = "normal" | "maximized" | "left" | "right";
export type DesktopWindow = {
  id: WindowId;
  rect: Rect;
  mode: Mode;
  minimized: boolean;
  z: number;
};
type Viewport = { width: number; height: number };
type WindowState = {
  windows: DesktopWindow[];
  active: WindowId | null;
  viewport: Viewport;
  counter: number;
  initialized: boolean;
  allowed: WindowId[];
  setAllowed: (ids: WindowId[]) => void;
  setViewport: (viewport: Viewport) => void;
  open: (id: WindowId) => void;
  focus: (id: WindowId) => void;
  close: (id: WindowId) => void;
  minimize: (id: WindowId) => void;
  setRect: (id: WindowId, rect: Rect) => void;
  setMode: (id: WindowId, mode: Mode) => void;
  toggleMaximize: (id: WindowId) => void;
};

const initialRect = { x: 0, y: 0, width: 560, height: 525 };
export const dockReserve = 82;
export function fitRect(rect: Rect, viewport: Viewport): Rect {
  const maxWidth = Math.max(1, viewport.width);
  const maxHeight = Math.max(1, viewport.height - dockReserve);
  const width = Math.min(Math.max(280, rect.width), maxWidth);
  const height = Math.min(Math.max(220, rect.height), maxHeight);
  return {
    width, height,
    x: Math.max(0, Math.min(rect.x, maxWidth - width)),
    y: Math.max(0, Math.min(rect.y, maxHeight - height)),
  };
}
export function displayedRect(window: DesktopWindow, viewport: Viewport): Rect {
  const height = Math.max(1, viewport.height - dockReserve);
  if (window.mode === "maximized") return { x: 0, y: 0, width: viewport.width, height };
  if (window.mode === "left" || window.mode === "right") {
    const half = Math.floor(viewport.width / 2);
    return { x: window.mode === "left" ? 0 : half, y: 0,
      width: window.mode === "left" ? half : viewport.width - half, height };
  }
  return fitRect(window.rect, viewport);
}
function topWindow(windows: DesktopWindow[]): WindowId | null {
  return windows.filter((item) => !item.minimized).sort((a, b) => b.z - a.z)[0]?.id ?? null;
}

const exiting = new WeakSet<Element>();
function animateExit(id: WindowId, kind: "close" | "minimize", commit: () => void) {
  if (typeof document === "undefined" || document.documentElement.dataset.windowAnimations === "false"
    || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { commit(); return; }
  const frame = document.querySelector<HTMLElement>('[data-window-id="' + id + '"]');
  if (!frame || !frame.animate || !frame.getClientRects().length) { commit(); return; }
  if (exiting.has(frame)) return;
  exiting.add(frame);
  const animation = frame.animate(kind === "minimize"
    ? [{ transform: "scale(1)", opacity: 1 }, { transform: "translateY(55px) scale(.82)", opacity: 0 }]
    : [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.96)", opacity: 0 }],
    { duration: 170, easing: "cubic-bezier(.2,.75,.3,1)", fill: "forwards" });
  const finish = () => { exiting.delete(frame); commit(); animation.cancel(); };
  animation.finished.then(finish, finish);
}

export const useWindowStore = create<WindowState>((set, get) => ({
  windows: [{ id: "about", rect: initialRect, mode: "normal", minimized: false, z: 1 }],
  active: "about",
  viewport: { width: 1200, height: 800 },
  counter: 1,
  initialized: false,
  allowed: ["home", "appearance", ...desktopApps.map((app) => app.id)],
  setAllowed: (ids) => set((state) => {
    const allowed = ["home" as const, "appearance" as const, ...ids];
    const windows = state.windows.filter((item) => allowed.includes(item.id));
    return { allowed, windows, active: topWindow(windows) };
  }),
  setViewport: (viewport) => set((state) => viewport.width <= 0 || viewport.height <= dockReserve || (state.initialized && state.viewport.width === viewport.width && state.viewport.height === viewport.height) ? state : ({
    viewport,
    initialized: true,
    windows: state.windows.map((item) => ({
      ...item,
      rect: fitRect(!state.initialized && item.id === "about"
        ? { ...initialRect, x: viewport.width * .23, y: (viewport.height - dockReserve - initialRect.height) / 2 }
        : item.rect, viewport),
    })),
  })),
  open: (id) => {
    if (id === "home") { get().open("about"); return; }
    if (!get().allowed.includes(id)) return;
    if (get().windows.some((item) => item.id === id)) {
      get().focus(id);
      return;
    }
    track("APP_OPEN", id);
    set((state) => {
      const offset = (state.windows.length % 5) * 22;
      const appearanceWidth = Math.max(1, Math.min(920, state.viewport.width - 32));
      const appearanceHeight = Math.max(1, Math.min(760, state.viewport.height - dockReserve - 32));
      const rect = fitRect(id === "appearance" ? {
        width: appearanceWidth, height: appearanceHeight,
        x: (state.viewport.width - appearanceWidth) / 2,
        y: (state.viewport.height - dockReserve - appearanceHeight) / 2,
      } : { width: 620, height: 600, x: state.viewport.width * .19 + offset, y: 44 + offset }, state.viewport);
      return { windows: [...state.windows, { id, rect, mode: "normal", minimized: false, z: state.counter + 1 }],
        active: id, counter: state.counter + 1 };
    });
  },
  focus: (id) => set((state) => {
    if (id !== "home" && state.windows.some((item) => item.id === id && item.minimized)) track("APP_OPEN", id);
    if (state.active === id && state.windows.some((item) => item.id === id && !item.minimized)) return state;
    return { active: id, counter: state.counter + 1,
      windows: state.windows.map((item) => item.id === id ? { ...item, minimized: false, z: state.counter + 1 } : item) };
  }),
  close: (id) => animateExit(id, "close", () => set((state) => {
    const windows = state.windows.filter((item) => item.id !== id);
    return { windows, active: topWindow(windows) };
  })),
  minimize: (id) => animateExit(id, "minimize", () => set((state) => {
    const windows = state.windows.map((item) => item.id === id ? { ...item, minimized: true } : item);
    return { windows, active: topWindow(windows) };
  })),
  setRect: (id, rect) => set((state) => ({
    windows: state.windows.map((item) => item.id === id ? { ...item, rect: fitRect(rect, state.viewport), mode: "normal" } : item),
  })),
  setMode: (id, mode) => set((state) => ({
    windows: state.windows.map((item) => item.id === id ? { ...item, mode } : item),
  })),
  toggleMaximize: (id) => {
    const item = get().windows.find((entry) => entry.id === id);
    if (item) get().setMode(id, item.mode === "maximized" ? "normal" : "maximized");
  },
}));

export function getWindowLabel(id: WindowId) {
  return id === "appearance" ? "Appearance" : id === "home" ? "Workspace home" : desktopApps.find((app) => app.id === id)?.label ?? id;
}