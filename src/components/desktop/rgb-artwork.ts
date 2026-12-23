import type { RgbStyle } from "@/lib/appearance";

type ArtStyle = Extract<RgbStyle, "knot" | "gravity" | "bloom">;
type Vec = [number, number, number];
const tau = Math.PI * 2;
const add = (a: Vec, b: Vec, s = 1): Vec => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => { const d = Math.hypot(...a) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
function rotate(a: Vec, x: number, y: number, z: number): Vec {
  const b: Vec = [a[0], a[1] * Math.cos(x) - a[2] * Math.sin(x), a[1] * Math.sin(x) + a[2] * Math.cos(x)];
  const c: Vec = [b[0] * Math.cos(y) + b[2] * Math.sin(y), b[1], -b[0] * Math.sin(y) + b[2] * Math.cos(y)];
  return [c[0] * Math.cos(z) - c[1] * Math.sin(z), c[0] * Math.sin(z) + c[1] * Math.cos(z), c[2]];
}
const hue = (n: number) => ((n % 360) + 360) % 360;
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function backdrop(ctx: CanvasRenderingContext2D, phase: number) {
  const bg = ctx.createLinearGradient(0, 0, 1000, 600);
  bg.addColorStop(0, "#171719"); bg.addColorStop(.5, "#242428"); bg.addColorStop(1, "#101114");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1000, 600);
  glow(ctx, 585, 305, 320, "hsla(" + hue(265 + phase * .3) + ",65%,36%,.15)");
  for (let i = 0; i < 220; i++) {
    const x = (i * 193 + 47) % 997, y = (i * 137 + 19) % 599;
    const a = .12 + (i % 7) * .045;
    ctx.fillStyle = "rgba(218,224,238," + a + ")";
    ctx.beginPath(); ctx.arc(x, y, i % 17 === 0 ? 1.35 : .45 + (i % 3) * .15, 0, tau); ctx.fill();
  }
}
type Face = { points: [number, number][]; depth: number; color: string; filament?: string };
function knot(ctx: CanvasRenderingContext2D, phase: number, brightness: number) {
  const angle = phase * Math.PI / 180;
  const turn = (p: Vec) => rotate(p, .48 + Math.sin(angle) * .15, -.38 + Math.cos(angle) * .12, -.32);
  const center = (t: number): Vec => [(1.55 + .62 * Math.cos(3 * t)) * Math.cos(2 * t),
    (1.55 + .62 * Math.cos(3 * t)) * Math.sin(2 * t), .62 * Math.sin(3 * t)];
  const project = (p: Vec): [number, number] => {
    const scale = 102 * 7 / (7 + p[2]);
    return [565 + p[0] * scale, 300 + p[1] * scale];
  };
  const path = new Path2D();
  for (let i = 0; i <= 240; i++) {
    const [x, y] = project(turn(center(i / 240 * tau)));
    if (!i) path.moveTo(x, y); else path.lineTo(x, y);
  }
  ctx.save(); ctx.globalAlpha = .42 * brightness; ctx.strokeStyle = "#a65aff";
  ctx.lineWidth = 24; ctx.shadowColor = "#8c46ff"; ctx.shadowBlur = 30; ctx.stroke(path); ctx.restore();
  const rows = 220, sides = 28;
  const rings: Vec[][] = [];
  const normals: Vec[][] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows * tau, c = center(t);
    const tangent = unit(sub(center(t + .001), center(t - .001)));
    const n = unit(cross(tangent, [0, 0, 1])), b = unit(cross(tangent, n));
    const ring: Vec[] = [], dirs: Vec[] = [];
    for (let j = 0; j < sides; j++) {
      const v = j / sides * tau + Math.sin(t * 3) * .32;
      const d = add([n[0] * Math.cos(v), n[1] * Math.cos(v), n[2] * Math.cos(v)], b, Math.sin(v));
      ring.push(turn(add(c, d, .235))); dirs.push(turn(d));
    }
    rings.push(ring); normals.push(dirs);
  }
  const light = unit([-.5, -.7, -1]), half = unit([light[0], light[1], light[2] - 1]);
  const faces: Face[] = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    const quad = [rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]];
    const normal = unit(add(normals[i][j], normals[i][k]));
    const diffuse = Math.max(0, dot(normal, light));
    const spec = Math.pow(Math.max(0, dot(normal, half)), 22);
    const stripe = j % 7 === 0 ? 22 : j % 7 === 1 ? 8 : 0;
    const reflection = Math.pow(Math.max(0, Math.sin(normal[0] * 8 + normal[1] * 5 + .8)), 14) * 13;
    const l = Math.min(95, (8 + diffuse * 29 + spec * 49 + stripe + reflection) * (.72 + brightness * .4));
    const h = hue(260 + i / rows * 360 + phase + j * 1.2);
    faces.push({ points: quad.map(project), depth: quad.reduce((sum, p) => sum + p[2], 0) / 4,
      color: "hsl(" + h + " " + (72 - spec * 30) + "% " + l + "%)",
      filament: j % 3 === 0 && normal[2] < .25
        ? "hsla(" + hue(h + 24) + ",90%,80%," + (.35 + diffuse * .45) * brightness + ")" : undefined });
  }
  faces.sort((a, b) => b.depth - a.depth);
  for (const face of faces) {
    ctx.beginPath(); face.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fillStyle = face.color; ctx.strokeStyle = face.color; ctx.lineWidth = .65; ctx.fill(); ctx.stroke();
    if (face.filament) {
      ctx.beginPath(); ctx.moveTo(...face.points[0]); ctx.lineTo(...face.points[1]);
      ctx.strokeStyle = face.filament; ctx.lineWidth = .85; ctx.stroke();
    }
  }
}
function gravity(ctx: CanvasRenderingContext2D, phase: number, brightness: number) {
  const cx = 565, cy = 310;
  glow(ctx, cx, cy, 260, "rgba(116,62,190,.22)");
  function disk(r: number, t: number): [number, number] {
    return [cx + Math.cos(t) * r * 1.16, cy + Math.sin(t) * r * .37 - Math.cos(t) * r * .13];
  }
  function diskLines(front: boolean) {
    for (let i = 0; i < 220; i++) {
      const r = 72 + i * .86;
      const start = front ? 0 : Math.PI;
      const h = hue(22 + i * 1.7 + Math.sin(phase * Math.PI / 180) * 18);
      ctx.beginPath();
      for (let j = 0; j <= 65; j++) {
        const t = start + j / 65 * Math.PI;
        const ripple = r + Math.sin(t * 9 + i * .24 + phase * Math.PI / 180) * 2;
        const [x, y] = disk(ripple, t);
        if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      const [leftX, leftY] = disk(r, Math.PI);
      const [rightX, rightY] = disk(r, 0);
      const color = ctx.createLinearGradient(leftX, leftY, rightX, rightY);
      color.addColorStop(0, "hsla(" + h + ",90%,42%," + (.42 * brightness) + ")");
      color.addColorStop(.38, "hsla(" + h + ",90%,57%," + (.65 * brightness) + ")");
      color.addColorStop(.72, "hsla(" + hue(h + 18) + ",85%,79%," + (.92 * brightness) + ")");
      color.addColorStop(1, "hsla(" + hue(h + 40) + ",85%,48%," + (.4 * brightness) + ")");
      ctx.strokeStyle = color;
      ctx.lineWidth = i % 11 === 0 ? 2.2 : 1; ctx.stroke();
    }
    // Hot particles travel around the disk at different orbital rates.
    for (let i = 0; i < 900; i++) {
      const r = 72 + ((i * 79) % 190);
      const t = ((i * .6180339 + phase / 360 * (1 + i % 3)) % 1) * tau;
      if ((Math.sin(t) >= 0) !== front) continue;
      const [x, y] = disk(r, t);
      const h = hue(30 + (r - 72) * .9 + phase);
      ctx.fillStyle = "hsla(" + h + ",90%,82%," + ((.25 + (i % 5) * .12) * brightness) + ")";
      ctx.beginPath(); ctx.arc(x, y, i % 13 === 0 ? 1.6 : .65, 0, tau); ctx.fill();
    }
  }
  diskLines(false);
  ctx.save();
  ctx.shadowColor = "#d77aff"; ctx.shadowBlur = 15 * brightness;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath(); ctx.ellipse(cx, cy + 1, 65 + i * .8, 65 + i * .8, 0, Math.PI, tau);
    ctx.strokeStyle = "hsla(" + hue(25 + i * 4 + phase) + ",90%,70%,.65)"; ctx.lineWidth = 1.3; ctx.stroke();
  }
  ctx.restore();
  const hole = ctx.createRadialGradient(cx - 15, cy - 20, 4, cx, cy, 68);
  hole.addColorStop(0, "#07070a"); hole.addColorStop(.82, "#0b0910"); hole.addColorStop(1, "#221527");
  ctx.fillStyle = hole; ctx.beginPath(); ctx.arc(cx, cy, 66, 0, tau); ctx.fill();
  diskLines(true);
}
function bloom(ctx: CanvasRenderingContext2D, phase: number, brightness: number) {
  const a = phase * Math.PI / 180;
  const turn = (p: Vec) => rotate(p, .48 + Math.sin(a) * .06, -.18, -.18 + Math.sin(a) * .06);
  const project = (p: Vec): [number, number] => {
    const q = turn(p), s = 112 * 7 / (7 + q[2]);
    return [565 + q[0] * s, 305 + q[1] * s];
  };
  glow(ctx, 565, 305, 270, "rgba(52,113,180,.22)");
  const layers = 5, petals = 12;
  for (let layer = 0; layer < layers; layer++) {
    const radius = 2.05 - layer * .34, z = .55 - layer * .23;
    for (let petal = 0; petal < petals; petal++) {
      const angle = petal / petals * tau + layer * .24;
      const point = (t: number, strand: number): [number, number] => {
        const spread = Math.sin(t * Math.PI) * strand * .25;
        const theta = angle + spread + t * .18;
        const r = .08 + radius * t;
        return project([r * Math.cos(theta), r * Math.sin(theta),
          z + Math.sin(t * Math.PI) * .58 - t * t * .34 + Math.sin(a) * t * .035]);
      };
      const root = point(0, 0), tip = point(1, 0);
      const h = hue(185 + petal * 12 + layer * 34 + phase);
      const fill = ctx.createLinearGradient(root[0], root[1], tip[0], tip[1]);
      fill.addColorStop(0, "hsla(" + hue(h + 45) + ",90%,75%,.35)");
      fill.addColorStop(.55, "hsla(" + h + ",85%,46%," + (.19 * brightness) + ")");
      fill.addColorStop(1, "hsla(" + hue(h + 25) + ",95%,68%," + (.3 * brightness) + ")");
      ctx.beginPath();
      for (let j = 0; j <= 42; j++) {
        const [x, y] = point(j / 42, -1);
        if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let j = 42; j >= 0; j--) { const [x, y] = point(j / 42, 1); ctx.lineTo(x, y); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      for (let strand = -9; strand <= 9; strand++) {
        ctx.beginPath();
        for (let j = 0; j <= 42; j++) {
          const [x, y] = point(j / 42, strand / 9);
          if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        const edge = strand === -9 || strand === 9;
        ctx.save();
        if (edge && layer === 0) { ctx.shadowColor = "hsl(" + h + ",95%,60%)"; ctx.shadowBlur = 6; }
        ctx.strokeStyle = "hsla(" + h + ",88%," + (edge ? 76 : 55 + layer * 4) + "%," + ((edge ? .95 : .46) * brightness) + ")";
        ctx.lineWidth = edge ? 1.5 : .7; ctx.stroke(); ctx.restore();
      }
      // Fine cross-ribs give each petal a woven surface.
      ctx.beginPath();
      for (let rib = 2; rib < 19; rib++) {
        const t = rib / 20;
        for (let j = 0; j <= 8; j++) {
          const [x, y] = point(t, -1 + j / 4);
          if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = "hsla(" + hue(h + 20) + ",85%,75%," + (.27 * brightness) + ")";
      ctx.lineWidth = .65; ctx.stroke();
    }
  }
  ctx.save(); ctx.shadowColor = "#fff0b3"; ctx.shadowBlur = 18;
  ctx.fillStyle = "#ffe3a0"; ctx.beginPath(); ctx.arc(565, 305, 4, 0, tau); ctx.fill(); ctx.restore();
}
export function paintArtwork(ctx: CanvasRenderingContext2D, style: ArtStyle, phase: number, brightness: number) {
  backdrop(ctx, phase);
  ctx.save();
  if (style === "knot") knot(ctx, phase, brightness);
  else if (style === "gravity") gravity(ctx, phase, brightness);
  else bloom(ctx, phase, brightness);
  ctx.restore();
}
