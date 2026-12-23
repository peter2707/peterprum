import "server-only";
import { cache } from "react";
import { auth } from "@/auth";
import { getDatabase } from "@/lib/database";
import { redirect } from "next/navigation";

export const getAdministrator = cache(async () => {
  try {
    const session = await auth();
    if (!session?.user?.id) return null;
    return await getDatabase().administrator.findUnique({
      where: { id: session.user.id }, select: { id: true, email: true, role: true },
    });
  } catch { return null; }
});

export async function requireAdministrator() {
  const administrator = await getAdministrator();
  if (!administrator) redirect("/admin/login");
  return administrator;
}

export async function requireOwner() {
  const administrator = await requireAdministrator();
  if (administrator.role !== "OWNER") redirect("/admin");
  return administrator;
}
