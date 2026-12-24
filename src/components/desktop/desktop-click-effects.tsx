"use client";

import { useEffect } from "react";

export function DesktopClickEffects({ surface }: { surface: React.RefObject<HTMLDivElement | null> }) {
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const ripples = new Set<HTMLElement>();
    const down = (event: PointerEvent) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches
        || event.pointerType === "touch" || event.target !== element || event.button !== 0) return;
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
      ], { duration: 950, easing: "cubic-bezier(.1,.65,.3,1)" });
      const remove = () => { ripple.remove(); ripples.delete(ripple); };
      animation.finished.then(remove, remove);
    };
    element.addEventListener("pointerdown", down);
    return () => {
      element.removeEventListener("pointerdown", down);
      ripples.forEach(node => node.remove());
    };
  }, [surface]);
  return null;
}
