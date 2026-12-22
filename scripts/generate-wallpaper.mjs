import { mkdirSync, writeFileSync } from "node:fs";

// Deterministic, original wireframe landscape for the desktop background.
const width = 1600;
let seed = 47;
function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
const gaussian = (x, z, cx, cz, sx, sz) =>
  Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
function point(x, z) {
  const mountain =
    2.8 * gaussian(x, z, 0.62, 0.54, 0.24, 0.19) +
    1.75 * gaussian(x, z, 0.12, 0.68, 0.21, 0.19) +
    1.25 * gaussian(x, z, 0.94, 0.72, 0.19, 0.18);
  const rough = 0.78 + 0.13 * Math.sin(x * 43 + z * 23)
    + 0.09 * Math.cos(x * 69 - z * 31);
  const scale = 0.39 + z * 0.85;
  return [800 + (x - 0.5) * 1850 * scale, 438 + z * 570 - mountain * rough * 118];
}
function line(points, color, opacity, thickness = 0.9) {
  const d = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  return `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${thickness}"/>`;
}
const stars = Array.from({ length: 245 }, () => {
  const x = random() * width;
  const y = random() * 520;
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.35 + random() * 1.05).toFixed(2)}" fill="#d3e7ff" opacity="${(0.15 + random() * 0.5).toFixed(2)}"/>`;
}).join("");
let mesh = "";
for (let i = 0; i <= 58; i++) {
  const z = i / 58;
  mesh += line(Array.from({ length: 151 }, (_, j) => point(j / 150, z)),
    "url(#mesh)", (0.25 + z * 0.42).toFixed(2), 0.85);
}
for (let i = 0; i <= 95; i++) {
  const x = i / 95;
  mesh += line(Array.from({ length: 81 }, (_, j) => point(x, j / 80)),
    "url(#mesh)", 0.38, 0.8);
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x2="0.75" y2="1"><stop stop-color="#07111f"/><stop offset=".48" stop-color="#14233e"/><stop offset=".78" stop-color="#29264e"/><stop offset="1" stop-color="#10172c"/></linearGradient>
  <radialGradient id="glow"><stop stop-color="#7470d9" stop-opacity=".42"/><stop offset=".5" stop-color="#4f47a1" stop-opacity=".15"/><stop offset="1" stop-color="#19213b" stop-opacity="0"/></radialGradient>
  <linearGradient id="mesh"><stop stop-color="#3278a7"/><stop offset=".48" stop-color="#54a9cf"/><stop offset=".76" stop-color="#9583e9"/><stop offset="1" stop-color="#6476c7"/></linearGradient>
  <linearGradient id="orb" x2="1" y2="1"><stop stop-color="#8cd7ff" stop-opacity=".7"/><stop offset="1" stop-color="#8273d8" stop-opacity=".15"/></linearGradient>
  <linearGradient id="fade" x2="0" y2="1"><stop stop-color="#0a1324" stop-opacity="0"/><stop offset="1" stop-color="#080e1c" stop-opacity=".8"/></linearGradient>
</defs>
<path fill="url(#sky)" d="M0 0h1600v1000H0z"/>
<ellipse cx="1160" cy="350" rx="620" ry="410" fill="url(#glow)"/>
${stars}
<g fill="none" stroke="url(#orb)">
  <circle cx="1185" cy="266" r="112" stroke-width="1.5"/>
  <circle cx="1185" cy="266" r="120" stroke-width=".7" opacity=".6"/>
  <circle cx="1185" cy="266" r="137" stroke-width=".6" opacity=".35"/>
  <ellipse cx="1185" cy="266" rx="178" ry="39" transform="rotate(-22 1185 266)" stroke-width="1" opacity=".65"/>
  <path d="M1040 266h290M1185 120v292" stroke-width=".6" opacity=".4"/>
</g>
<g>${mesh}</g>
<path fill="url(#fade)" d="M0 650h1600v350H0z"/>
</svg>`;
mkdirSync("public/wallpapers", { recursive: true });
writeFileSync("public/wallpapers/terrain.svg", svg);
