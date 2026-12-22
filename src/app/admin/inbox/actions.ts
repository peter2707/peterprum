"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdministrator } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { parseId } from "@/lib/cms/validation";

export async function messageAction(form: FormData) {
  const admin = await requireAdministrator();
  const id = parseId(form.get("id"));
  const action = String(form.get("action"));
  if (!["READ", "UNREAD", "ARCHIVED", "SPAM", "DELETE"].includes(action)) throw new Error("Invalid action.");
  if (action === "DELETE" && form.get("confirmed") !== "yes") throw new Error("Confirmation required.");
  await getDatabase().$transaction(async tx => {
    if (action === "DELETE") await tx.contactMessage.delete({ where: { id } });
    else await tx.contactMessage.update({ where: { id }, data: { status: action as "READ" | "UNREAD" | "ARCHIVED" | "SPAM" } });
    await tx.auditLog.create({ data: { administratorId: admin.id, action, resource: "contact", resourceId: id } });
  });
  revalidatePath("/admin/inbox"); revalidatePath("/admin");
  redirect("/admin/inbox");
}