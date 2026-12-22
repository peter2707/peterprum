"use server";

import { revalidatePath } from "next/cache";
import { requireAdministrator } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { parseId } from "@/lib/cms/validation";
import { removeFile } from "@/lib/media/files";

export async function updateAlt(form: FormData) {
  const admin = await requireAdministrator();
  const id = parseId(form.get("id"));
  const altText = String(form.get("altText") || "").trim();
  if (altText.length > 300) throw new Error("Alternative text is too long.");
  await getDatabase().$transaction(async tx => {
    const asset = await tx.mediaAsset.findUniqueOrThrow({ where: { id } });
    if (asset.kind === "IMAGE" && !altText) throw new Error("Alternative text is required.");
    await tx.mediaAsset.update({ where: { id }, data: { altText } });
    await tx.auditLog.create({ data: { administratorId: admin.id, action: "UPDATE", resource: "media", resourceId: id } });
  });
  revalidatePath("/admin/media"); revalidatePath("/");
}

export async function deleteMedia(form: FormData) {
  const admin = await requireAdministrator();
  const id = parseId(form.get("id"));
  if (form.get("confirmed") !== "yes") throw new Error("Confirmation required.");
  const key = await getDatabase().$transaction(async tx => {
    const asset = await tx.mediaAsset.findUniqueOrThrow({ where: { id }, include: {
      _count: { select: { profileImages: true, profileResumes: true, projectMedia: true, certifications: true } } } });
    if (Object.values(asset._count).some(Boolean)) throw new Error("Remove content references before deleting this asset.");
    await tx.mediaAsset.delete({ where: { id } });
    await tx.auditLog.create({ data: { administratorId: admin.id, action: "DELETE", resource: "media", resourceId: id } });
    return asset.storageKey;
  });
  if (!key.startsWith("/")) {
    try { await removeFile(key); } catch { console.error("Stored media cleanup failed for asset", id); }
  }
  revalidatePath("/admin/media");
}