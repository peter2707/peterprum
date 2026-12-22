import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const base = process.env.TEST_BASE_URL || "http://localhost:3111";
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const profile = await mkdtemp(path.join(tmpdir(), "peter-port-browser-"));
const browser = spawn(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"], { windowsHide: true, stdio: "ignore" });
let socket;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  let port;
  for (let i = 0; i < 100; i++) {
    try { port = (await readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]; break; } catch { await delay(100); }
  }
  assert.ok(port, "Chrome debugging port did not start");
  const target = await (await fetch("http://127.0.0.1:" + port + "/json/new?about:blank", { method: "PUT" })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    const callback = pending.get(message.id);
    if (callback) { pending.delete(message.id); if (message.error) callback.reject(message.error); else callback.resolve(message.result); }
  };
  function send(method, params = {}) {
    const id = ++sequence;
    return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  }
  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error("Browser evaluation failed");
    return result.result.value;
  }
  async function wait(expression) {
    for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await delay(100); }
    throw new Error("Browser condition timed out: " + expression);
  }
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.cspViolations = []; addEventListener('securitypolicyviolation', e => window.cspViolations.push({directive:e.violatedDirective, blocked:e.blockedURI, source:e.sourceFile, line:e.lineNumber}));" });
  await send("Page.navigate", { url: base });
  await wait("document.querySelector('[aria-label=\"Open application launcher\"]') && document.readyState === 'complete'");
  await delay(800);
  await evaluate("document.querySelector('[aria-label=\"Open application launcher\"]').click()");
  await wait("document.querySelector('dialog[open]') !== null");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await wait("document.querySelector('dialog[open]') === null");
  await evaluate("document.querySelector('[aria-label=\"Projects\"]')?.click()");
  await wait("document.querySelector('[aria-label=\"Projects window controls\"]') !== null");
  const before = await evaluate("document.querySelector('[aria-label=\"Projects window controls\"]').getBoundingClientRect().x");
  await evaluate("document.querySelector('[aria-label=\"Projects window controls\"]').focus()");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
  await delay(150);
  const after = await evaluate("document.querySelector('[aria-label=\"Projects window controls\"]').getBoundingClientRect().x");
  assert.ok(after < before, "Keyboard moves the window");
  assert.deepEqual(await evaluate("window.cspViolations"), []);
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: base + "/about" });
  await wait("document.querySelector('.public-nav') !== null && document.readyState === 'complete'");
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "Mobile page fits viewport");
  assert.deepEqual(await evaluate("window.cspViolations"), []);
  console.log("Browser smoke checks passed.");
} finally {
  socket?.close();
  browser.kill();
  await delay(500);
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}