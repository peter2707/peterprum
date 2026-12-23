"use client";

import { useEffect, useState } from "react";
import { readAppearance, saveAppearance } from "@/lib/appearance";

export function EasterEggs() {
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
  return null;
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
