"use client";

import { useEffect, useState } from "react";

import { appearanceDefaults as defaults, appearanceKey as key, appearanceEvent as eventName, readAppearance, applyAppearance as apply, saveAppearance as save, type Appearance, type RgbStyle } from "@/lib/appearance";
import { RgbCanvas } from "./rgb-canvas";

const styles: { id: RgbStyle; label: string; description: string }[] = [
  { id: "terrain", label: "Prism terrain", description: "A wireframe landscape with travelling colours." },
  { id: "ribbons", label: "Aurora ribbons", description: "Layered, flowing waves across charcoal." },
  { id: "orbit", label: "Orbital lattice", description: "A rotating, rainbow-lit geometric form." },
];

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
    {value.wallpaper === "rgb" && <>
      <h2>RGB designs</h2>
      <div className="rgb-designs">
        {styles.map(style => <button key={style.id} className="rgb-design" aria-pressed={value.rgbStyle === style.id}
          onClick={() => update({ ...value, rgbStyle: style.id })}>
          <RgbCanvas style={style.id} animated={false} />
          <strong>{style.label}</strong><span>{style.description}</span>
        </button>)}
      </div>
    </>}
    <h2>RGB lighting</h2>
    <label className="appearance-row"><span>Animated lighting</span><input type="checkbox" checked={value.lighting} onChange={e => update({ ...value, lighting: e.target.checked })} /></label>
    <label className="appearance-row"><span>Cycle duration · {value.speed}s</span><input type="range" min="6" max="30" value={value.speed} onChange={e => update({ ...value, speed: Number(e.target.value) })} /></label>
    <label className="appearance-row"><span>Brightness · {value.brightness}%</span><input type="range" min="20" max="100" value={value.brightness} onChange={e => update({ ...value, brightness: Number(e.target.value) })} /></label>
    <button className="portfolio-back" onClick={() => update(defaults)}>Restore defaults</button>
  </div>;
}
