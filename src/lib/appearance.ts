export type RgbStyle = "terrain" | "ribbons" | "orbit" | "knot" | "gravity" | "bloom" | "quantum" | "ocean" | "city" | "fractal";
export type Appearance = { wallpaper: "default" | "charcoal" | "mist" | "rgb"; rgbStyle: RgbStyle; lighting: boolean; speed: number; brightness: number; cursor: boolean; animations: boolean; reactive: boolean };
export const appearanceDefaults: Appearance = { wallpaper: "default", rgbStyle: "knot", lighting: true, speed: 14, brightness: 65, cursor: true, animations: true, reactive: true };
export const appearanceKey = "peterprum-appearance";
export const appearanceEvent = "peterprum-appearance-change";

export function readAppearance(): Appearance {
  try {
    const value = JSON.parse(localStorage.getItem(appearanceKey) || "{}");
    return {
      cursor: typeof value.cursor === "boolean" ? value.cursor : true,
      animations: typeof value.animations === "boolean" ? value.animations : true,
      reactive: typeof value.reactive === "boolean" ? value.reactive : true,
      wallpaper: ["default", "charcoal", "mist", "rgb"].includes(value.wallpaper) ? value.wallpaper : appearanceDefaults.wallpaper,
      rgbStyle: ["terrain", "ribbons", "orbit", "knot", "gravity", "bloom", "quantum", "ocean", "city", "fractal"].includes(value.rgbStyle) ? value.rgbStyle : appearanceDefaults.rgbStyle,
      lighting: typeof value.lighting === "boolean" ? value.lighting : appearanceDefaults.lighting,
      speed: Number.isFinite(value.speed) ? Math.max(6, Math.min(30, value.speed)) : appearanceDefaults.speed,
      brightness: Number.isFinite(value.brightness) ? Math.max(20, Math.min(100, value.brightness)) : appearanceDefaults.brightness,
    };
  } catch { return appearanceDefaults; }
}
export function applyAppearance(value: Appearance) {
  const root = document.documentElement;
  root.dataset.wallpaperStyle = value.wallpaper;
  root.dataset.customCursor = String(value.cursor);
  root.dataset.windowAnimations = String(value.animations);
  root.dataset.reactiveWallpaper = String(value.reactive);
  root.dataset.rgbEnabled = String(value.lighting);
  root.style.setProperty("--rgb-duration", value.speed + "s");
  root.style.setProperty("--rgb-opacity", String(value.brightness / 100));
}
export function saveAppearance(value: Appearance) {
  applyAppearance(value);
  try { localStorage.setItem(appearanceKey, JSON.stringify(value)); } catch { /* Storage may be disabled. */ }
  window.dispatchEvent(new Event(appearanceEvent));
}
