import { LoadingScreen } from "@/components/loading-screen";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdministrator } from "@/lib/auth/authorize";
import { AdminShell } from "@/components/admin/shell";

async function ProtectedWorkspace({ children }: { children: React.ReactNode }) {
  await connection();
  const admin = await requireAdministrator();
  return <AdminShell email={admin.email} role={admin.role}>{children}</AdminShell>;
}
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LoadingScreen />}>
    <ProtectedWorkspace>{children}</ProtectedWorkspace>
  </Suspense>;
}
