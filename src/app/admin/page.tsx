import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdministrator } from "@/lib/auth/authorize";
import { logout } from "./actions";

async function AdminWorkspace() {
  await connection();
  const admin = await requireAdministrator();
  return <main className="admin-screen">
    <section className="admin-card">
      <p className="eyebrow"><span className="eyebrow-line" /> Protected workspace</p>
      <h1>Administration</h1>
      <p>Signed in as {admin.email} · {admin.role.toLowerCase()}</p>
      <p>The content dashboard is scheduled for Phase 9.</p>
      <form action={logout} className="admin-form"><button type="submit">Sign out</button></form>
    </section>
  </main>;
}

export default function AdminPage() {
  return <Suspense fallback={<main className="admin-screen" aria-label="Loading administration" />}><AdminWorkspace /></Suspense>;
}
