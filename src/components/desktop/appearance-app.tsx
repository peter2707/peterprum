"use client";

import { useEffect, useState } from "react";

import { appearanceDefaults as defaults, appearanceKey as key, appearanceEvent as eventName, readAppearance, applyAppearance as apply, saveAppearance as save, type Appearance, type RgbStyle } from "@/lib/appearance";
import { RgbCanvas } from "./rgb-canvas";

const styles: { id: RgbStyle; label: string; description: string; meaning: string; technique: string }[] = [
  { id: "knot", label: "Spectral knot", description: "A continuous, rainbow-lit 3D knot.",
    meaning: "Interconnected systems and continuous learning.",
    technique: "A parametric 3D tube with depth sorting and directional lighting." },
  { id: "gravity", label: "Gravity well", description: "A black hole surrounded by a glowing disk.",
    meaning: "Curiosity and exploration of the unknown.",
    technique: "Projected orbital paths, animated particles and layered colour gradients." },
  { id: "bloom", label: "Electric bloom", description: "A flower formed from luminous petals.",
    meaning: "Creative growth and the emergence of complex patterns.",
    technique: "Layered parametric petals projected from 3D coordinates." },
  { id: "terrain", label: "Prism terrain", description: "A rainbow wireframe landscape.",
    meaning: "Progress across a changing technical landscape.",
    technique: "A perspective grid shaped by overlapping sine waves." },
  { id: "ribbons", label: "Aurora ribbons", description: "Flowing bands of coloured light.",
    meaning: "Adaptability and the flow of ideas.",
    technique: "Layered wave equations with moving colour gradients." },
  { id: "orbit", label: "Orbital lattice", description: "A geometric ring of intersecting lines.",
    meaning: "Structure, balance and connected components.",
    technique: "A projected torus drawn from intersecting circular paths." },
  { id: "quantum", label: "Quantum field", description: "Thousands of luminous particles trace a changing field.",
    meaning: "Ideas moving through connected systems.", technique: "Particles follow a procedural vector field." },
  { id: "ocean", label: "Chromatic ocean", description: "A reflective surface with shifting rainbow waves.",
    meaning: "Adaptability and continuous progress.", technique: "Perspective-projected waves with colour based on height." },
  { id: "city", label: "Neon city", description: "A wireframe skyline with illuminated windows.",
    meaning: "Building connected digital spaces.", technique: "Procedural buildings, projected edges and animated lights." },
  { id: "fractal", label: "Fractal universe", description: "A rotating field of branching geometric forms.",
    meaning: "Complexity emerging from simple rules.", technique: "Recursive branching and layered radial geometry." },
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
          <strong>{style.label}</strong>
          <span>{style.description}</span>
          <span><b>Meaning</b> {style.meaning}</span>
          <span><b>Technique</b> {style.technique}</span>
        </button>)}
      </div>
    </>}
    <h2>RGB lighting</h2>
    <label className="appearance-row"><span>Animated lighting</span><input type="checkbox" checked={value.lighting} onChange={e => update({ ...value, lighting: e.target.checked })} /></label>
    <label className="appearance-row"><span>Cycle duration · {value.speed}s</span><input type="range" min="6" max="30" value={value.speed} onChange={e => update({ ...value, speed: Number(e.target.value) })} /></label>
    <label className="appearance-row"><span>Brightness · {value.brightness}%</span><input type="range" min="20" max="100" value={value.brightness} onChange={e => update({ ...value, brightness: Number(e.target.value) })} /></label>
    <h2>Desktop effects</h2>
    <label className="appearance-row"><span>Wallpaper click ripple</span><input type="checkbox" checked={value.clickRipple}
      onChange={e => update({ ...value, clickRipple: e.target.checked })} /></label>
    <label className="appearance-row"><span>Custom arrow pointer</span><input type="checkbox" checked={value.cursor}
      onChange={e => update({ ...value, cursor: e.target.checked })} /></label>
    <button className="portfolio-back" onClick={() => update(defaults)}>Restore defaults</button>
  </div>;
}
