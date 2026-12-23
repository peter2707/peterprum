"use client";

import { useEffect, useRef, useState } from "react";

type Point = [number, number, number];
const curves: Point[][] = Array.from({ length: 62 }, (_, index) =>
  Array.from({ length: 49 }, (_, step) => {
    const u = index < 18 ? step / 48 * Math.PI * 2 : (index - 18) / 44 * Math.PI * 2;
    const v = index < 18 ? index / 18 * Math.PI * 2 : step / 48 * Math.PI * 2;
    const r = 100 + 36 * Math.cos(v);
    return [r * Math.cos(u), r * Math.sin(u), 36 * Math.sin(v)];
  })
);

function projectCurve(points: Point[], angle: number) {
  const cx = Math.cos(.95), sx = Math.sin(.95);
  const cy = Math.cos(angle), sy = Math.sin(angle);
  return points.map(([x, y, z], i) => {
    const rx = x * cy + z * sy, rz = -x * sy + z * cy;
    const ry = y * cx - rz * sx, depth = y * sx + rz * cx;
    const scale = 430 / (430 + depth);
    return (i ? "L" : "M") + (200 + (rx * .94 - ry * .34) * scale).toFixed(2)
      + " " + (200 + (rx * .34 + ry * .94) * scale).toFixed(2);
  }).join(" ") + "Z";
}

export function Sculpture() {
  const svg = useRef<SVGSVGElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const element = svg.current;
    if (!element || paused) return;
    const paths = Array.from(element.querySelectorAll<SVGPathElement>("[data-torus]"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false, frame = 0, last = 0, elapsed = 0;
    function animate(now: number) {
      if (!visible || motion.matches) { frame = 0; last = 0; return; }
      if (!last) last = now;
      if (now - last >= 33) {
        elapsed += Math.min(now - last, 100);
        last = now;
        const angle = elapsed / 28000 * Math.PI * 2;
        paths.forEach((path, i) => path.setAttribute("d", projectCurve(curves[i], angle)));
      }
      frame = requestAnimationFrame(animate);
    }
    const update = () => {
      if (visible && !motion.matches && !frame) frame = requestAnimationFrame(animate);
      if ((!visible || motion.matches) && frame) { cancelAnimationFrame(frame); frame = 0; last = 0; }
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(element);
    motion.addEventListener("change", update);
    return () => { observer.disconnect(); motion.removeEventListener("change", update); cancelAnimationFrame(frame); };
  }, [paused]);
  return <div className={`about-sculpture ${paused ? "paused" : ""}`}>
    <svg ref={svg} viewBox="0 0 400 400" aria-hidden="true">
      <defs><linearGradient id="torus-ink" x2="1" y2="1"><stop stopColor="#65e1e8" /><stop offset=".5" stopColor="#689eff" /><stop offset="1" stopColor="#ae91ff" /></linearGradient></defs>
      <circle cx="200" cy="200" r="177" className="sculpture-guide" />
      <circle cx="200" cy="200" r="161" className="sculpture-guide" strokeDasharray="2 7" />
      <g fill="none" stroke="url(#torus-ink)" strokeWidth="1.05">
        {curves.map((points, i) => <path data-torus="" key={i} d={projectCurve(points, 0)} />)}
      </g>
    </svg>
    <button className="sculpture-toggle" type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
      {paused ? "Resume motion" : "Pause motion"}
    </button>
  </div>;
}
