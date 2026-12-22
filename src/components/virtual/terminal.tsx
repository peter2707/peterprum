"use client";

import { track } from "@/lib/analytics/client";
import { commandCategory } from "@/lib/analytics/events";


import { useEffect, useRef } from "react";
import "@xterm/xterm/css/xterm.css";
import { displayPath, visitorHome } from "./filesystem";
import { usePublicContent } from "./content-context";
import { completeCommand, runCommand } from "./commands";
import { useWindowStore } from "../desktop/window-store";

export function VirtualTerminal() {
  const container = useRef<HTMLDivElement>(null);
  const { filesystem } = usePublicContent();
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let cleanup = () => {};
    async function initialize() {
      const [{ Terminal }, { FitAddon }] = await Promise.all([import("@xterm/xterm"), import("@xterm/addon-fit")]);
      if (disposed || !element) return;
      const terminal = new Terminal({
        cursorBlink: true,
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: 13,
        convertEol: true,
        scrollback: 1000,
        theme: { background: "#0b1423", foreground: "#d5e4f7", cursor: "#8de4eb", selectionBackground: "#395778" },
      });
      const fit = new FitAddon();
      terminal.loadAddon(fit);
      terminal.open(element);
      let cwd = visitorHome;
      let line = "";
      let cursor = 0;
      let historyIndex = 0;
      const history: string[] = [];
      const clean = (text: string) => text.replace(/[\x00-\x1f\x7f-\x9f]/g, "");
      const prompt = () => {
        const path = displayPath(cwd);
        const short = path.length > 27 ? "…" + path.slice(-26) : path;
        return `visitor@portfolio:${short}$ `;
      };
      const draw = () => {
        const prefix = prompt();
        const available = Math.max(1, terminal.cols - prefix.length - 1);
        const start = Math.max(0, cursor - available + 1);
        const visible = line.slice(start, start + available);
        terminal.write("\r\x1b[2K\x1b[36m" + prefix + "\x1b[0m" + visible);
        const back = visible.length - (cursor - start);
        if (back > 0) terminal.write(`\x1b[${back}D`);
      };
      const submit = () => {
        terminal.write("\r\n");
        const input = line.trim();
        line = ""; cursor = 0;
        if (input) {
          history.push(input);
          track("TERMINAL_CATEGORY", commandCategory(input.split(/\s+/)[0].toLowerCase()));
          const result = runCommand(input, cwd, history, filesystem);
          if (result.cwd) cwd = result.cwd;
          const color = result.tone === "error" ? "\x1b[31m" : result.tone === "success" ? "\x1b[32m" : "";
          for (const output of result.lines) terminal.write(color + clean(output) + "\x1b[0m\r\n");
          if (result.action?.type === "clear") terminal.clear();
          if (result.action?.type === "open") useWindowStore.getState().open(result.action.id);
          if (result.action?.type === "theme") {
            const theme = result.action.theme;
            document.documentElement.dataset.theme = theme;
            localStorage.setItem("peter-port-theme", theme);
            window.dispatchEvent(new CustomEvent("peter-port-theme", { detail: theme }));
          }
          if (result.action?.type === "exit") { useWindowStore.getState().close("terminal"); return; }
        }
        historyIndex = history.length;
        draw();
      };
      const input = terminal.onData((data) => {
        if (data === "\r" || data === "\n") { submit(); return; }
        if (data === "\x7f" || data === "\b") {
          if (cursor > 0) { line = line.slice(0, cursor - 1) + line.slice(cursor); cursor--; }
        } else if (data === "\x1b[A" || data === "\x1b[B") {
          historyIndex = Math.max(0, Math.min(history.length, historyIndex + (data.endsWith("A") ? -1 : 1)));
          line = history[historyIndex] ?? ""; cursor = line.length;
        } else if (data === "\x1b[D") cursor = Math.max(0, cursor - 1);
        else if (data === "\x1b[C") cursor = Math.min(line.length, cursor + 1);
        else if (data === "\x1b[H" || data === "\x01") cursor = 0;
        else if (data === "\x1b[F" || data === "\x05") cursor = line.length;
        else if (data === "\x1b[3~") line = line.slice(0, cursor) + line.slice(cursor + 1);
        else if (data === "\x03") { terminal.write("^C\r\n"); line = ""; cursor = 0; draw(); return; }
        else if (data === "\x0c") { terminal.clear(); draw(); return; }
        else if (data === "\t") {
          line = completeCommand(line.slice(0, cursor), cwd, filesystem) + line.slice(cursor);
          cursor = line.length;
        } else if (!data.startsWith("\x1b")) {
          const inserted = clean(data.replace(/[\r\n\t]/g, " ")).slice(0, 500 - line.length);
          line = line.slice(0, cursor) + inserted + line.slice(cursor);
          cursor += inserted.length;
        } else return;
        draw();
      });
      const resize = () => { if (element.clientWidth && element.clientHeight) fit.fit(); };
      const observer = new ResizeObserver(resize);
      observer.observe(element);
      resize();
      terminal.writeln("\x1b[36mpeter-port virtual terminal\x1b[0m");
      terminal.writeln("Type help to list available commands.\r\n");
      draw();
      terminal.focus();
      cleanup = () => { observer.disconnect(); input.dispose(); terminal.dispose(); };
    }
    initialize().catch(() => {
      if (!disposed && element) element.textContent = "Terminal could not be initialized.";
    });
    return () => { disposed = true; cleanup(); };
  }, [filesystem]);
  return <div className="terminal-container" ref={container} aria-label="Virtual terminal" />;
}
