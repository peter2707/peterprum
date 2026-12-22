"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function MediaUpload() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/media", { method: "POST", body: form });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message || "Upload failed.");
      element.reset(); setMessage("Upload complete."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setBusy(false); }
  }
  return <form className="cms-panel cms-form" onSubmit={upload}>
    <label>File <input name="file" type="file" required accept="image/png,image/jpeg,image/webp,application/pdf" /></label>
    <label>PDF type <select name="kind"><option value="DOCUMENT">Document</option><option value="RESUME">Resume</option></select></label>
    <label>Alternative text for images <input name="altText" maxLength={300} /></label>
    <small>PNG, JPEG, WebP or PDF, up to 4 MB.</small>
    <button disabled={busy}>{busy ? "Uploading…" : "Upload file"}</button><p role="status">{message}</p>
  </form>;
}