import "server-only";
import { auth } from "@/auth";
import { getDatabase } from "@/lib/database";
import { redirect } from "next/navigation";

export async function getAdministrator() {
  try {
    const session = await auth();
    if (!session?.user?.id) return null;
    return await getDatabase().administrator.findUnique({
      where: { id: session.user.id }, select: { id: true, email: true, role: true },
    });
  } catch { return null; }
}

export async function requireAdministrator() {
  const administrator = await getAdministrator();
  if (!administrator) redirect("/admin/login");
  return administrator;
}
