"use client";

import { useEffect, useRef, useState } from "react";
import { Search, House, X } from "lucide-react";
import { desktopApps } from "./apps";
import { usePublicContent } from "../virtual/content-context";
import { useWindowStore, type WindowId } from "./window-store";

export function ApplicationLauncher({ onClose }: { onClose: () => void }) {
  const { content: { settings } } = usePublicContent();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const open = useWindowStore((state) => state.open);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const entries = [
    { id: "home" as WindowId, label: "Workspace home", icon: House, color: "cyan" },
    ...desktopApps.filter((app) => settings.visibleApps.includes(app.id) && (app.id !== "contact" || settings.contactEnabled)),
  ].filter((app) => app.label.toLowerCase().includes(query.trim().toLowerCase()));

  function launch(id: WindowId) {
    open(id);
    onClose();
  }

  return (
    <dialog ref={dialog} className="launcher-dialog" aria-labelledby="launcher-title"
      onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="launcher-inner">
        <div className="launcher-heading">
          <div><p className="eyebrow">Desktop</p><h2 id="launcher-title">Applications</h2></div>
          <button className="icon-button" aria-label="Close launcher" onClick={onClose}><X size={18} /></button>
        </div>
        <label className="launcher-search">
          <Search size={18} />
          <input aria-label="Search applications" autoFocus placeholder="Search applications…" value={query} onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && entries[0]) launch(entries[0].id); }} />
        </label>
        <div className="launcher-grid">
          {entries.map(({ id, label, icon: Icon, color }) => (
            <button key={id} onClick={() => launch(id)}>
              <span className={`app-icon ${color}`}><Icon size={24} /></span>
              <span>{label}</span>
            </button>
          ))}
          {entries.length === 0 && <p className="launcher-empty" role="status">No applications found.</p>}
        </div>
        <p className="launcher-hint">Esc to close · Ctrl / ⌘ K to open</p>
      </div>
    </dialog>
  );
}
