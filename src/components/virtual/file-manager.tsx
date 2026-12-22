"use client";

import { track } from "@/lib/analytics/client";


import { useState } from "react";
import { ArrowLeft, ChevronRight, Download, FileText, Folder, Grid2X2, List, Search, ExternalLink } from "lucide-react";
import { resolvePath, visitorHome, type VirtualNode } from "./filesystem";
import { usePublicContent } from "./content-context";
import { useWindowStore } from "../desktop/window-store";

function downloadNode(node: VirtualNode) {
  if (node.download && node.app === "resume") track("RESUME_DOWNLOAD");
  const url = node.download || URL.createObjectURL(new Blob([node.text || ""], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = node.name;
  anchor.click();
  if (!node.download) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function VirtualFiles() {
  const { filesystem: { childrenOf, getNode, virtualFiles } } = usePublicContent();
  const [path, setPath] = useState(visitorHome);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [backStack, setBackStack] = useState<string[]>([]);
  const openApp = useWindowStore((state) => state.open);
  const current = selected ? getNode(selected) : undefined;
  const all = query.trim()
    ? [...virtualFiles.values()].filter((node) => node.path.startsWith(path === "/" ? "/" : path + "/")
      && node.name.toLowerCase().includes(query.toLowerCase().trim()))
    : childrenOf(path);
  const crumbs = path.split("/").filter(Boolean);
  function navigate(next: string) {
    const resolved = resolvePath(next, path);
    if (getNode(resolved)?.kind !== "directory" || resolved === path) return;
    setBackStack((stack) => [...stack, path]);
    setPath(resolved); setSelected(null); setQuery("");
  }
  function back() {
    const previous = backStack.at(-1);
    if (!previous) return;
    setPath(previous); setBackStack(backStack.slice(0, -1)); setSelected(null); setQuery("");
  }
  function activate(node: VirtualNode) {
    if (node.kind === "directory") navigate(node.path);
    else setSelected(node.path);
  }
  return <div className="file-manager">
    <div className="file-toolbar">
      <button className="file-tool" onClick={back} disabled={!backStack.length} aria-label="Go back"><ArrowLeft size={17} /></button>
      <div className="file-breadcrumb" aria-label="Directory breadcrumbs">
        <button onClick={() => navigate("/")}>/</button>
        {crumbs.map((part, index) => <span key={index}><ChevronRight size={13} />
          <button onClick={() => navigate("/" + crumbs.slice(0, index + 1).join("/"))}>{part}</button></span>)}
      </div>
      <button className="file-tool" aria-label="Grid view" aria-pressed={layout === "grid"} onClick={() => setLayout("grid")}><Grid2X2 size={16} /></button>
      <button className="file-tool" aria-label="List view" aria-pressed={layout === "list"} onClick={() => setLayout("list")}><List size={17} /></button>
    </div>
    <label className="file-search"><Search size={16} /><input aria-label="Search virtual files" placeholder="Search this folder"
      value={query} onChange={(event) => { setQuery(event.target.value); setSelected(null); }} /></label>
    <div className={`file-items ${layout}`}>
      {all.map((node) => <button key={node.path} className="file-item" aria-pressed={selected === node.path}
        onClick={() => activate(node)}>
        {node.kind === "directory" ? <Folder size={layout === "grid" ? 32 : 19} /> : <FileText size={layout === "grid" ? 32 : 19} />}
        <span>{node.name}{query && <small>{node.path}</small>}</span>
      </button>)}
    </div>
    {!all.length && <p className="file-empty" role="status">No files found.</p>}
    {current && <section className="file-preview" aria-label="File preview">
      <h2>{current.name}</h2>
      {current.download ? <iframe title="PDF preview" src={current.download} /> : <pre>{current.text}</pre>}
      <div className="file-preview-actions">
        {current.app && <button onClick={() => current.app && openApp(current.app)}><ExternalLink size={15} /> Open application</button>}
        <button onClick={() => downloadNode(current)}><Download size={15} /> Download</button>
      </div>
    </section>}
  </div>;
}
