"use client";

import { useEffect, useRef, useState } from "react";
import { readAppearance, saveAppearance } from "@/lib/appearance";

export function DesktopEffects({ surface }: { surface: React.RefObject<HTMLDivElement | null> }) {
  const glow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = surface.current;
    const light = glow.current;
    if (!element || !light) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let x = 0, y = 0;
    const ripples = new Set<HTMLElement>();
    const enabled = () => document.documentElement.dataset.reactiveWallpaper !== "false" && !motion.matches;
    const move = (event: PointerEvent) => {
      if (!enabled() || event.pointerType === "touch" || event.target !== element) { light.style.opacity = "0"; return; }
      const bounds = element.getBoundingClientRect();
      x = event.clientX - bounds.left; y = event.clientY - bounds.top;
      if (!frame) frame = requestAnimationFrame(() => {
        light.style.transform = "translate(" + x + "px," + y + "px)";
        light.style.opacity = "1"; frame = 0;
      });
    };
    const leave = () => { cancelAnimationFrame(frame); frame = 0; light.style.opacity = "0"; };
    const down = (event: PointerEvent) => {
      if (!enabled() || event.target !== element || event.button !== 0) return;
      const bounds = element.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "wallpaper-ripple";
      ripple.style.left = event.clientX - bounds.left + "px";
      ripple.style.top = event.clientY - bounds.top + "px";
      light.parentElement?.appendChild(ripple);
      ripples.add(ripple);
      const animation = ripple.animate([
        { transform: "translate(-50%, -50%) scale(.08)", opacity: .85 },
        { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
      ], { duration: 950, easing: "cubic-bezier(.1,.65,.3,1)" });
      const remove = () => { ripple.remove(); ripples.delete(ripple); };
      animation.finished.then(remove, remove);
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", leave);
    element.addEventListener("pointerdown", down);
    motion.addEventListener("change", leave);
    window.addEventListener("peterprum-appearance-change", leave);
    return () => {
      element.removeEventListener("pointermove", move); element.removeEventListener("pointerleave", leave);
      element.removeEventListener("pointerdown", down); motion.removeEventListener("change", leave);
      window.removeEventListener("peterprum-appearance-change", leave);
      leave(); ripples.forEach(node => node.remove());
    };
  }, [surface]);
  useEffect(() => {
    const sequence = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let index = 0, last = 0;
    const key = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target instanceof Element && target.closest("input, textarea, [contenteditable=true], .terminal-container")) return;
      const now = Date.now();
      if (now - last > 2000) index = 0;
      last = now;
      const value = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      index = value === sequence[index] ? index + 1 : value === sequence[0] ? 1 : 0;
      if (index === sequence.length) {
        index = 0;
        saveAppearance({ ...readAppearance(), wallpaper: "rgb", rgbStyle: "fractal" });
        window.dispatchEvent(new CustomEvent("desktop-surprise", { detail: "Secret unlocked · Fractal universe" }));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return <div className="wallpaper-effects" aria-hidden="true"><div className="wallpaper-glow" ref={glow} /></div>;
}

export function SurpriseNotice() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    let timer = 0;
    const show = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(""), 3500);
    };
    window.addEventListener("desktop-surprise", show);
    return () => { window.removeEventListener("desktop-surprise", show); window.clearTimeout(timer); };
  }, []);
  return message ? <div className="surprise-notice" role="status">{message}</div> : null;
}
