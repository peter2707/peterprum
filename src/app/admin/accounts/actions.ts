"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/authorize";
import { adminAccountInput } from "@/lib/auth/admin-accounts";
import { hashPassword } from "@/lib/auth/password";
import { getDatabase } from "@/lib/database";

export type AccountState = { error?: string; success?: string };
export async function createAdminAccount(_previous: AccountState, form: FormData): Promise<AccountState> {
  const owner = await requireOwner();
  const parsed = adminAccountInput.safeParse({
    email: form.get("email"), password: form.get("password"), confirmation: form.get("confirmation"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid account details." };
  const { email, password } = parsed.data;
  const db = getDatabase();
  try {
    if (await db.administrator.findUnique({ where: { email }, select: { id: true } }))
      return { error: "An account with that email already exists." };
    const passwordHash = await hashPassword(password);
    await db.$transaction(async tx => {
      const account = await tx.administrator.create({ data: { email, passwordHash, role: "ADMIN" }, select: { id: true } });
      await tx.auditLog.create({ data: { administratorId: owner.id, action: "ADMIN_CREATED", resource: "administrator", resourceId: account.id } });
    });
  } catch {
    return { error: "Could not create the account. Check the email and try again." };
  }
  revalidatePath("/admin/accounts");
  return { success: "Administrator account created." };
}
