"use client";

import { useEffect, useState } from "react";
import { Activity, Cpu, Gauge, Layers, MemoryStick, Pause, Play } from "lucide-react";
import { useWindowStore } from "./window-store";

type Sample = { fps: number; frameMs: number; heap: number | null; uptime: number };
type MemoryPerformance = Performance & { memory?: { usedJSHeapSize: number } };

export function SystemMonitor() {
  const [running, setRunning] = useState(true);
  const [sample, setSample] = useState<Sample | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const windows = useWindowStore(state => state.windows);
  const viewport = useWindowStore(state => state.viewport);
  const active = useWindowStore(state => state.active === "system");
  useEffect(() => {
    if (!running || !active) return;
    let frame = 0, count = 0, start = 0;
    const tick = (now: number) => {
      if (document.hidden) { count = 0; start = now; frame = requestAnimationFrame(tick); return; }
      if (!start) start = now;
      count++;
      if (now - start >= 1000) {
        const fps = Math.round(count * 1000 / (now - start));
        const heap = (performance as MemoryPerformance).memory?.usedJSHeapSize;
        setSample({ fps, frameMs: Math.round((now - start) / count * 10) / 10,
          heap: heap == null ? null : Math.round(heap / 1048576), uptime: Math.floor(now / 1000) });
        setHistory(previous => [...previous.slice(-29), fps]);
        count = 0; start = now;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, active]);
  const points = history.map((fps, i) => (i * 300 / Math.max(1, history.length - 1)) + "," + (90 - Math.min(120, fps) / 120 * 80)).join(" ");
  const visible = windows.filter(window => !window.minimized).length;
  const metrics = [
    { label: "Frame rate", value: sample ? sample.fps + " fps" : "Sampling", icon: Gauge },
    { label: "Frame time", value: sample ? sample.frameMs + " ms" : "Sampling", icon: Cpu },
    { label: "JS heap", value: sample?.heap != null ? sample.heap + " MB" : "Unavailable", icon: MemoryStick },
    { label: "Windows", value: visible + " visible / " + windows.length + " open", icon: Layers },
  ];
  return <div className="portfolio-view system-monitor" role="region" aria-label="System Monitor">
    <header className="portfolio-heading"><p className="eyebrow">Workspace diagnostics</p><h1>System Monitor</h1>
      <p className="portfolio-description">Live measurements from this browser session.</p></header>
    <div className="monitor-grid">{metrics.map(({ label, value, icon: Icon }) =>
      <div className="monitor-metric" key={label}><Icon size={18} /><span>{label}</span><strong>{value}</strong></div>)}</div>
    <section className="monitor-chart"><div className="monitor-chart-heading"><strong><Activity size={16} /> Frame rate</strong>
      <button className="portfolio-back" onClick={() => setRunning(!running)}>{running ? <Pause size={14} /> : <Play size={14} />}{running ? "Pause" : "Resume"}</button></div>
      <svg viewBox="0 0 300 100" role="img" aria-label="Frame rate history, up to 120 frames per second">
        {[10, 50, 90].map(y => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="currentColor" opacity=".16" />)}
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <p>Last 30 samples · {running ? active ? "Live" : "Paused while unfocused" : "Paused"}</p>
    </section>
    <p className="monitor-foot">Desktop area {viewport.width + " x " + viewport.height} | Session {sample ? sample.uptime + "s" : "-"}</p>
    <p className="monitor-foot">Heap measurements depend on browser support. All readings stay in this tab.</p>
  </div>;
}
