type Landscape = "quantum" | "ocean" | "city" | "fractal";
const TAU = Math.PI * 2;
const color = (h: number, a: number, l = 65) => "hsla(" + ((h % 360 + 360) % 360) + ",90%," + l + "%," + a + ")";
const random = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
type Point = [number, number];

function stroke(ctx: CanvasRenderingContext2D, points: Point[], ink: string, width = 1) {
  if (!points.length) return;
  ctx.beginPath(); ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke();
}

export function paintLandscape(ctx: CanvasRenderingContext2D, style: Landscape, phase: number, brightness: number) {
  const t = phase * Math.PI / 180;
  const bg = ctx.createLinearGradient(0, 0, 1000, 600);
  bg.addColorStop(0, "#151517"); bg.addColorStop(.55, "#242429"); bg.addColorStop(1, "#101114");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1000, 600);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = "rgba(220,225,235," + (.12 + random(i + 2) * .3) + ")";
    ctx.beginPath(); ctx.arc(random(i * 3 + 1) * 1000, random(i * 3 + 2) * 600, .5 + random(i * 3 + 3), 0, TAU); ctx.fill();
  }
  const b = Math.max(.2, brightness);
  if (style === "quantum") {
    for (let i = 0; i < 1050; i++) {
      let x = random(i * 7 + 1) * 1080 - 40, y = random(i * 7 + 2) * 620 - 10;
      const points: Point[] = [[x, y]];
      for (let j = 0; j < 18; j++) {
        const angle = Math.sin(x * .008 + t) * 2.6 + Math.cos(y * .012 - t) * 2.2 + x * .003;
        x += Math.cos(angle) * 3.3; y += Math.sin(angle) * 3.3;
        points.push([x, y]);
      }
      const hue = x * .3 + y * .18 + phase;
      stroke(ctx, points, color(hue, b * (.42 + random(i * 7 + 3) * .85)), .65 + random(i * 7 + 4) * .65);
      if (i % 6 === 0) {
        ctx.fillStyle = color(hue, b, 80);
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, TAU); ctx.fill();
      }
    }
  } else if (style === "ocean") {
    const glow = ctx.createRadialGradient(550, 220, 0, 550, 220, 240);
    glow.addColorStop(0, color(215 + phase, .22 * b)); glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow; ctx.fillRect(300, 0, 500, 460);
    function wave(u: number, z: number): Point {
      const height = Math.sin(u * 12 + z * 8 + Math.sin(t)) * .58
        + Math.cos(u * 21 - z * 11 + Math.cos(t) * .6) * .28 + Math.sin(u * 6 - z * 16) * .18;
      return [500 + (u - .5) * (340 + z * 1500), 220 + z * 400 - height * (12 + z * 100)];
    }
    for (let i = 0; i < 82; i++) {
      const z = i / 81, points: Point[] = [];
      for (let j = 0; j <= 100; j++) points.push(wave(-.2 + j / 100 * 1.4, z));
      stroke(ctx, points, color(185 + z * 130 + phase + Math.sin(z * 16) * 32, b * (.5 + z * .7)), 1.1);
    }
    for (let i = 0; i < 104; i++) {
      const points: Point[] = [];
      for (let j = 0; j <= 60; j++) points.push(wave(-.2 + i / 103 * 1.4, j / 60));
      stroke(ctx, points, color(190 + i * 1.2 + phase, b * .58), .8);
    }
  } else if (style === "city") {
    const halo = ctx.createRadialGradient(555, 280, 0, 555, 280, 290);
    halo.addColorStop(0, color(305 + phase, .22 * b)); halo.addColorStop(1, "transparent");
    ctx.fillStyle = halo; ctx.fillRect(200, 0, 700, 570);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 26; i++) {
        const seed = row * 100 + i;
        const x = -70 + i * 45 + (row % 2) * 22, base = 350 + row * 74;
        const width = 23 + random(seed + 14) * 25, height = (35 + random(seed + 5) * 130) * (1 + row * .14);
        const depth = 10 + row * 3, hue = 185 + random(seed + 22) * 145 + phase;
        ctx.fillStyle = "#19191e"; ctx.fillRect(x, base - height, width, height);
        stroke(ctx, [[x, base], [x, base-height], [x+width, base-height], [x+width, base], [x, base]], color(hue, b * .85));
        stroke(ctx, [[x, base-height], [x+depth, base-height-depth], [x+width+depth, base-height-depth], [x+width, base-height], [x+width+depth, base-height-depth], [x+width+depth, base-depth], [x+width, base]], color(hue + 35, b * .65));
        for (let y = 9; y < height - 4; y += 9) for (let col = 5; col < width - 3; col += 7) {
          const flicker = .35 + .65 * Math.abs(Math.sin(t + seed + y * .12 + col));
          if (random(seed * 200 + y * 7 + col) > .3) {
            ctx.fillStyle = color(hue + y, Math.min(1, b * flicker * 1.35), 72); ctx.fillRect(x + col, base - height + y, 2.5, 3.5);
          }
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const y = 500 + i * i * .5;
      stroke(ctx, [[0, y], [1000, y]], color(210 + i * 6 + phase, b * .35));
    }
    for (let i = 0; i < 44; i++) stroke(ctx, [[500 + (i - 22) * 9, 495], [500 + (i - 22) * 42, 650]], color(250 + phase, b * .3));
  } else {
    ctx.save(); ctx.translate(550, 300); ctx.rotate(Math.sin(t) * .14);
    for (let ring = 0; ring < 7; ring++) {
      const radius = 28 + ring * 36, count = 6 + ring * 2;
      for (let i = 0; i < count; i++) {
        const angle = i / count * TAU + ring * .21 + Math.sin(t) * .06;
        ctx.save(); ctx.rotate(angle); ctx.translate(radius, 0);
        function branch(length: number, depth: number, hue: number) {
          stroke(ctx, [[0, 0], [length, 0]], color(hue, b * (.45 + depth * .12)), .7 + depth * .2);
          if (!depth) return;
          for (const direction of [-1, 1]) {
            ctx.save(); ctx.translate(length * .7, 0); ctx.rotate(direction * .65);
            branch(length * .59, depth - 1, hue + direction * 15); ctx.restore();
          }
        }
        branch(24 + ring * 4, 4, phase + angle * 180 / Math.PI + ring * 18);
        ctx.restore();
      }
      const points: Point[] = [];
      for (let i = 0; i <= 180; i++) {
        const a = i / 180 * TAU, r = radius + Math.sin(a * count + t) * 5;
        points.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      stroke(ctx, points, color(phase + ring * 42, b * .45));
    }
    // Interlocking curves connect the recursive branches.
    for (let layer = 0; layer < 12; layer++) {
      const points: Point[] = [];
      for (let i = 0; i <= 720; i++) {
        const a = i / 720 * TAU;
        const r = 90 + layer * 13 + Math.sin(a * (5 + layer % 3) + t) * (16 + layer * 2);
        points.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      stroke(ctx, points, color(phase + layer * 24, b * .62), .9);
    }
    ctx.restore();
  }
}
