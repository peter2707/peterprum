"use client";

import { useEffect, useState } from "react";
import { appearanceDefaults, appearanceEvent, appearanceKey, readAppearance } from "@/lib/appearance";
import { RgbCanvas } from "./rgb-canvas";

export function RgbWallpaper() {
  const [settings, setSettings] = useState(appearanceDefaults);
  useEffect(() => {
    const sync = () => setSettings(readAppearance());
    const storage = (event: StorageEvent) => { if (event.key === appearanceKey) sync(); };
    sync();
    window.addEventListener(appearanceEvent, sync);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener(appearanceEvent, sync); window.removeEventListener("storage", storage); };
  }, []);
  if (settings.wallpaper !== "rgb") return null;
  return <div className="rgb-wallpaper"><RgbCanvas style={settings.rgbStyle} animated={settings.lighting}
    speed={settings.speed} brightness={settings.brightness / 100} /></div>;
}
