import { Suspense } from "react";
import { connection } from "next/server";
import { requireOwner } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { AccountForm } from "@/components/admin/account-form";
import { AdminContentLoading } from "@/components/admin/content-loading";

async function Accounts() {
  await connection();
  await requireOwner();
  const accounts = await getDatabase().administrator.findMany({
    select: { id: true, email: true, role: true }, orderBy: { createdAt: "asc" },
  });
  return <>
    <div className="cms-heading"><div><p className="eyebrow">Access management</p><h1>Administrator accounts</h1></div></div>
    <div className="cms-columns">
      <section className="cms-panel"><h2>Existing accounts</h2>
        <ul>{accounts.map(account => <li key={account.id}><span>{account.email}</span><span className="cms-badge">{account.role}</span></li>)}</ul>
      </section>
      <section className="cms-panel"><h2>Add administrator</h2><AccountForm /></section>
    </div>
  </>;
}
export default function AccountsPage() {
  return <Suspense fallback={<AdminContentLoading />}><Accounts /></Suspense>;
}
