"use client";

import { useEffect } from "react";
import { appearanceEvent, appearanceKey, readAppearance } from "@/lib/appearance";

export function DesktopClickEffects({ surface }: { surface: React.RefObject<HTMLDivElement | null> }) {
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const ripples = new Set<HTMLElement>();
    let enabled = readAppearance().clickRipple;
    const down = (event: PointerEvent) => {
      if (!enabled || event.button !== 0) return;
      const target = event.target;
      if (target instanceof Element && target.closest(".managed-window, .shortcut-column, .desktop-dock, .appearance-trigger, .desktop-context-menu")) return;
      const bounds = element.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "wallpaper-ripple";
      ripple.style.left = event.clientX - bounds.left + "px";
      ripple.style.top = event.clientY - bounds.top + "px";
      element.appendChild(ripple);
      ripples.add(ripple);
      const animation = ripple.animate([
        { transform: "translate(-50%, -50%) scale(.08)", opacity: .85 },
        { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
      ], { duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 220 : 850,
        easing: "cubic-bezier(.1,.65,.3,1)" });
      const remove = () => { ripple.remove(); ripples.delete(ripple); };
      animation.finished.then(remove, remove);
    };
    const sync = () => {
      enabled = readAppearance().clickRipple;
      if (!enabled) {
        ripples.forEach(node => node.remove());
        ripples.clear();
      }
    };
    const storage = (event: StorageEvent) => { if (event.key === appearanceKey) sync(); };
    element.addEventListener("pointerdown", down);
    window.addEventListener(appearanceEvent, sync);
    window.addEventListener("storage", storage);
    return () => {
      element.removeEventListener("pointerdown", down);
      window.removeEventListener(appearanceEvent, sync);
      window.removeEventListener("storage", storage);
      ripples.forEach(node => node.remove());
    };
  }, [surface]);
  return null;
}
