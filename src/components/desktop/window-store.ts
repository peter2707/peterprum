import { track } from "@/lib/analytics/client";
import { create } from "zustand";
import { desktopApps, type DesktopApp } from "./apps";

export type WindowId = "home" | DesktopApp["id"];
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

const initialRect = { x: 0, y: 0, width: 560, height: 350 };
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

export const useWindowStore = create<WindowState>((set, get) => ({
  windows: [{ id: "home", rect: initialRect, mode: "normal", minimized: false, z: 1 }],
  active: "home",
  viewport: { width: 1200, height: 800 },
  counter: 1,
  initialized: false,
  allowed: ["home", ...desktopApps.map((app) => app.id)],
  setAllowed: (ids) => set((state) => {
    const allowed = ["home" as const, ...ids];
    const windows = state.windows.filter((item) => allowed.includes(item.id));
    return { allowed, windows, active: topWindow(windows) };
  }),
  setViewport: (viewport) => set((state) => state.initialized && state.viewport.width === viewport.width && state.viewport.height === viewport.height ? state : ({
    viewport,
    initialized: true,
    windows: state.windows.map((item) => ({
      ...item,
      rect: fitRect(!state.initialized && item.id === "home"
        ? { ...initialRect, x: viewport.width * .23, y: (viewport.height - dockReserve - initialRect.height) / 2 }
        : item.rect, viewport),
    })),
  })),
  open: (id) => {
    if (!get().allowed.includes(id)) return;
    if (get().windows.some((item) => item.id === id)) {
      get().focus(id);
      return;
    }
    if (id !== "home") track("APP_OPEN", id);
    set((state) => {
      const offset = (state.windows.length % 5) * 22;
      const rect = fitRect({ width: id === "home" ? 560 : 620, height: id === "home" ? 350 : 400,
        x: id === "home" ? state.viewport.width * .23 : state.viewport.width * .19 + offset,
        y: id === "home" ? (state.viewport.height - dockReserve - 350) / 2 : 44 + offset }, state.viewport);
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
  close: (id) => set((state) => {
    const windows = state.windows.filter((item) => item.id !== id);
    return { windows, active: topWindow(windows) };
  }),
  minimize: (id) => set((state) => {
    const windows = state.windows.map((item) => item.id === id ? { ...item, minimized: true } : item);
    return { windows, active: topWindow(windows) };
  }),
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
  return id === "home" ? "Workspace home" : desktopApps.find((app) => app.id === id)?.label ?? id;
}