import { gzipSync } from "node:zlib";

const base = process.env.TEST_BASE_URL || "http://localhost:3112";
const samples = [];
let html = "";
for (let i = 0; i < 5; i++) {
  const start = performance.now();
  const response = await fetch(base + "/");
  if (!response.ok) throw new Error("Homepage returned " + response.status);
  const ttfb = performance.now() - start;
  html = await response.text();
  samples.push({ ttfb, total: performance.now() - start });
}
const scripts = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+\.js(?:\?[^"]*)?)"/g)].map(match => match[1]))];
const chunks = await Promise.all(scripts.map(async src => {
  const response = await fetch(new URL(src, base));
  if (!response.ok) throw new Error("Chunk returned " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  return { bytes: bytes.length, gzip: gzipSync(bytes).length };
}));
const median = values => Math.round(values.sort((a, b) => a - b)[Math.floor(values.length / 2)]);
console.log(JSON.stringify({ url: base, samples: samples.length, medianTtfbMs: median(samples.map(s => s.ttfb)),
  medianHtmlMs: median(samples.map(s => s.total)), htmlGzipBytes: gzipSync(html).length, initialScriptCount: scripts.length,
  initialScriptBytes: chunks.reduce((n, c) => n + c.bytes, 0), initialScriptGzipBytes: chunks.reduce((n, c) => n + c.gzip, 0) }, null, 2));