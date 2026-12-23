"use client";

import { useEffect, useRef } from "react";
import { paintArtwork } from "./rgb-artwork";
import { paintLandscape } from "./rgb-landscape";
import type { RgbStyle } from "@/lib/appearance";

function paint(ctx: CanvasRenderingContext2D, style: RgbStyle, phase: number, brightness: number) {
  if (style === "quantum" || style === "ocean" || style === "city" || style === "fractal") {
    paintLandscape(ctx, style, phase, brightness);
    return;
  }
  if (style === "knot" || style === "gravity" || style === "bloom") {
    paintArtwork(ctx, style, phase, brightness);
    return;
  }
  const w = 1000, h = 600;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#191919"); bg.addColorStop(.55, "#242424"); bg.addColorStop(1, "#151515");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  // A fixed star field keeps the dark sky calm as the lines change colour.
  for (let i = 0; i < 100; i++) {
    const x = ((i * 193 + 43) % 997), y = ((i * 73 + 31) % 310);
    ctx.fillStyle = "rgba(225,225,225," + (.12 + (i % 5) * .055) + ")";
    ctx.beginPath(); ctx.arc(x, y, .5 + (i % 3) * .3, 0, Math.PI * 2); ctx.fill();
  }
  const gradients = Array.from({ length: 12 }, (_, index) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h * .2);
    for (let stop = 0; stop <= 8; stop++) {
      const hue = (stop * 45 + phase + index * 13) % 360;
      gradient.addColorStop(stop / 8, "hsl(" + hue + " 88% 66%)");
    }
    return gradient;
  });
  function line(index: number, points: (t: number) => [number, number], opacity: number, segments = 100) {
    ctx.beginPath();
    for (let j = 0; j <= segments; j++) {
      const [x, y] = points(j / segments);
      if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = gradients[index % gradients.length];
    ctx.globalAlpha = opacity * brightness; ctx.lineWidth = 1.15; ctx.stroke();
  }
  if (style === "terrain") {
    function project(u: number, z: number): [number, number] {
      const wave = Math.sin(u * 10 + z * 5 + Math.sin(phase * Math.PI / 180) * .35) * .55
        + Math.cos(u * 17 - z * 8) * .3 + Math.sin(u * 5 + z * 11) * .25;
      return [500 + (u - .5) * (440 + z * 1120), 285 + z * 350 - wave * (22 + z * 90)];
    }
    for (let i = 0; i < 58; i++) {
      const z = i / 57;
      line(i, t => project(-.55 + t * 2.1, z), .35 + z * .5);
    }
    for (let i = 0; i < 88; i++) {
      const u = -.55 + i / 87 * 2.1;
      line(i + 4, t => project(u, t), .48, 64);
    }
  } else if (style === "ribbons") {
    for (let i = 0; i < 144; i++) {
      const band = Math.floor(i / 36), offset = i % 36;
      line(i, t => {
        const x = -100 + t * 1200;
        const envelope = Math.sin(t * Math.PI);
        const y = 190 + band * 100 + offset * 1.8
          + Math.sin(t * 7 + band * 1.2 + Math.sin(phase * Math.PI / 180) * .5) * (32 + 34 * envelope)
          + Math.cos(t * 13 + band) * 12;
        return [x, y];
      }, .35 + (offset / 36) * .45);
    }
  } else {
    const rotation = .5 + Math.sin(phase * Math.PI / 180) * .22;
    function orbit(u: number, v: number): [number, number] {
      const radius = 145 + 46 * Math.cos(v);
      const x = radius * Math.cos(u), y = radius * Math.sin(u), z = 46 * Math.sin(v);
      const ry = y * Math.cos(rotation) - z * Math.sin(rotation);
      const rz = y * Math.sin(rotation) + z * Math.cos(rotation);
      const perspective = 650 / (650 + rz);
      return [500 + x * perspective * 1.35, 320 + ry * perspective * 1.1];
    }
    for (let i = 0; i < 112; i++) {
      const u = i / 112 * Math.PI * 2;
      line(i, t => orbit(u + Math.sin(t * Math.PI * 2) * .08, t * Math.PI * 2), .68, 64);
    }
    for (let i = 0; i < 36; i++) {
      const v = i / 36 * Math.PI * 2;
      line(i + 3, t => orbit(t * Math.PI * 2, v), .55, 100);
    }
  }
  ctx.globalAlpha = 1;
}

export function RgbCanvas({ style, animated, speed = 14, brightness = .65 }: {
  style: RgbStyle; animated: boolean; speed?: number; brightness?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = -Infinity, width = 0, height = 0;
    const start = performance.now();
    function draw(now: number) {
      if (!canvas || !ctx) return;
      if (now - last >= 1000 / (style === "knot" || style === "fractal" ? 12 : style === "bloom" || style === "quantum" || style === "city" || style === "ocean" ? 16 : 24)) {
        ctx.setTransform(width / 1000, 0, 0, height / 600, 0, 0);
        const phase = animated && !motion.matches ? ((now - start) / (speed * 1000) * 360) % 360 : 0;
        paint(ctx, style, phase, brightness);
        last = now;
      }
      if (animated && !motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function resize() {
      if (!canvas) return;
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.width = Math.max(1, Math.round(bounds.width * ratio));
      height = canvas.height = Math.max(1, Math.round(bounds.height * ratio));
      last = -Infinity;
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion.addEventListener("change", resize);
    document.addEventListener("visibilitychange", resize);
    resize();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      motion.removeEventListener("change", resize);
      document.removeEventListener("visibilitychange", resize);
    };
  }, [style, animated, speed, brightness]);
  return <canvas ref={ref} aria-hidden="true" className="rgb-canvas" />;
}
