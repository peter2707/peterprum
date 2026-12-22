import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdministrator } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { AdminShell } from "@/components/admin/shell";
import { messageAction } from "./actions";

async function Inbox({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const admin = await requireAdministrator();
  const params = await searchParams;
  const statuses = ["UNREAD", "READ", "ARCHIVED", "SPAM"] as const;
  const status = statuses.find(s => s === params.status) || "UNREAD";
  const page = Math.max(1, Math.min(100000, Math.floor(Number(params.page) || 1)));
  const db = getDatabase();
  const [messages, count] = await Promise.all([
    db.contactMessage.findMany({ where: { status }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 20, take: 20 }),
    db.contactMessage.count({ where: { status } }),
  ]);
  return <AdminShell email={admin.email} section="inbox">
    <div className="cms-heading"><h1>Contact inbox</h1></div>
    <nav className="portfolio-filters">{statuses.map(s => <Link key={s} aria-current={s === status ? "page" : undefined} href={"/admin/inbox?status=" + s}>{s}</Link>)}</nav>
    <p>{count} messages · Page {page}</p>
    {messages.map(m => <article className="cms-panel" key={m.id}>
      <h2>{m.name}</h2><p><a href={"mailto:" + encodeURIComponent(m.email)}>{m.email}</a> · {m.createdAt.toISOString().slice(0, 10)}</p>
      <p className="message-body">{m.message}</p>
      <form action={messageAction} className="portfolio-filters"><input type="hidden" name="id" value={m.id} />
        {statuses.filter(s => s !== status).map(s => <button key={s} name="action" value={s}>Mark {s.toLowerCase()}</button>)}
        <label><input type="checkbox" name="confirmed" value="yes" /> Confirm delete</label><button name="action" value="DELETE">Delete</button>
      </form>
    </article>)}
    {!messages.length && <p>No messages in this folder.</p>}
    <nav className="portfolio-filters">{page > 1 && <Link href={`/admin/inbox?status=${status}&page=${page - 1}`}>Previous</Link>}
      {page * 20 < count && <Link href={`/admin/inbox?status=${status}&page=${page + 1}`}>Next</Link>}</nav>
  </AdminShell>;
}
export default function InboxPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<main>Loading inbox…</main>}><Inbox {...props} /></Suspense>;
}