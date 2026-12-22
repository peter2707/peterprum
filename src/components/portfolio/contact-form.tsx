"use client";

import { useState, type FormEvent } from "react";

export function ContactForm() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json() as { message: string };
      setStatus(result.message);
      if (response.ok) form.reset();
    } catch { setStatus("Unable to send your message right now."); }
    finally { setBusy(false); }
  }
  return <form className="contact-form" onSubmit={submit}>
    <label>Name<input name="name" required maxLength={100} autoComplete="name" /></label>
    <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
    <label>Message<textarea name="message" required minLength={10} maxLength={3000} rows={5} /></label>
    <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" maxLength={200} /></label></div>
    <button className="return-button" type="submit" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
    <p role="status">{status}</p>
  </form>;
}