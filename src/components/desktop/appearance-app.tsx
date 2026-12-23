"use client";

import { useEffect, useState } from "react";

type Appearance = { wallpaper: "default" | "charcoal" | "mist" | "rgb"; lighting: boolean; speed: number; brightness: number };
const defaults: Appearance = { wallpaper: "default", lighting: true, speed: 14, brightness: 65 };
const key = "peterprum-appearance";
const eventName = "peterprum-appearance-change";
function readAppearance(): Appearance {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    return {
      wallpaper: ["default", "charcoal", "mist", "rgb"].includes(value.wallpaper) ? value.wallpaper : defaults.wallpaper,
      lighting: typeof value.lighting === "boolean" ? value.lighting : defaults.lighting,
      speed: Number.isFinite(value.speed) ? Math.max(6, Math.min(30, value.speed)) : defaults.speed,
      brightness: Number.isFinite(value.brightness) ? Math.max(20, Math.min(100, value.brightness)) : defaults.brightness,
    };
  } catch { return defaults; }
}
function apply(value: Appearance) {
  const root = document.documentElement;
  root.dataset.wallpaperStyle = value.wallpaper;
  root.dataset.rgbEnabled = String(value.lighting);
  root.style.setProperty("--rgb-duration", value.speed + "s");
  root.style.setProperty("--rgb-opacity", String(value.brightness / 100));
}
function save(value: Appearance) {
  apply(value);
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage may be disabled. */ }
  window.dispatchEvent(new Event(eventName));
}
export function AppearanceSync() {
  useEffect(() => {
    const sync = () => apply(readAppearance());
    const storage = (event: StorageEvent) => { if (event.key === key) sync(); };
    sync();
    window.addEventListener("storage", storage);
    return () => window.removeEventListener("storage", storage);
  }, []);
  return null;
}
export function AppearanceApp() {
  const [value, setValue] = useState(defaults);
  useEffect(() => {
    const sync = () => setValue(readAppearance());
    sync();
    window.addEventListener(eventName, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(eventName, sync); window.removeEventListener("storage", sync); };
  }, []);
  function update(next: Appearance) { setValue(next); save(next); }
  return <div className="portfolio-view appearance-view">
    <header className="portfolio-heading"><p className="eyebrow">Desktop preferences</p><h1>Appearance</h1></header>
    <h2>Wallpaper</h2>
    <div className="appearance-options">
      {([["default", "System default"], ["charcoal", "Charcoal"], ["mist", "Light gray"], ["rgb", "RGB"]] as const).map(([id, label]) =>
        <button key={id} className="appearance-option" aria-pressed={value.wallpaper === id} onClick={() => update({ ...value, wallpaper: id })}>
          <span className={"wallpaper-swatch swatch-" + id} />{label}
        </button>)}
    </div>
    <h2>RGB lighting</h2>
    <label className="appearance-row"><span>Animated lighting</span><input type="checkbox" checked={value.lighting} onChange={e => update({ ...value, lighting: e.target.checked })} /></label>
    <label className="appearance-row"><span>Cycle duration · {value.speed}s</span><input type="range" min="6" max="30" value={value.speed} onChange={e => update({ ...value, speed: Number(e.target.value) })} /></label>
    <label className="appearance-row"><span>Brightness · {value.brightness}%</span><input type="range" min="20" max="100" value={value.brightness} onChange={e => update({ ...value, brightness: Number(e.target.value) })} /></label>
    <button className="portfolio-back" onClick={() => update(defaults)}>Restore defaults</button>
  </div>;
}
