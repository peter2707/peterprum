import { readFile, writeFile, copyFile } from "node:fs/promises";
import sharp from "sharp";

const logo = await readFile("public/brand-mark.svg");
await copyFile("public/brand-mark.svg", "src/app/icon.svg");

const sizes = [32, 48, 64];
const images = await Promise.all(sizes.map(size => sharp(logo).resize(size, size).png().toBuffer()));
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
for (let i = 0; i < sizes.length; i++) {
  const entry = 6 + i * 16;
  header[entry] = sizes[i];
  header[entry + 1] = sizes[i];
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(images[i].length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += images[i].length;
}
await writeFile("src/app/favicon.ico", Buffer.concat([header, ...images]));

const card = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="bg" x2="1" y2="1"><stop stop-color="#24455a"/><stop offset="1" stop-color="#0b1423"/></linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0v48" fill="none" stroke="#8de4eb" stroke-opacity=".09"/></pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect x="80" y="496" width="64" height="5" rx="2" fill="#f4c978"/>
  <text x="80" y="375" fill="#eef4ff" font-family="Arial, sans-serif" font-size="92" font-weight="700">Peter Prum</text>
  <text x="84" y="444" fill="#a8dce5" font-family="Arial, sans-serif" font-size="36">Portfolio workspace</text>
</svg>`);
const mark = await sharp(logo).resize(144, 144).png().toBuffer();
await sharp(card).composite([{ input: mark, left: 80, top: 126 }]).png().toFile("src/app/opengraph-image.png");