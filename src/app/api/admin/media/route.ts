import { isSameOrigin } from "@/lib/security/origin";
import { monitored } from "@/lib/monitoring";
import { getAdministrator } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { maxFileBytes, validateFile, storeFile, removeFile } from "@/lib/media/files";
import { revalidatePath } from "next/cache";

async function handlePost(request: Request) {
  const admin = await getAdministrator();
  if (!admin) return Response.json({ message: "Sign in required." }, { status: 401 });
  if (!isSameOrigin(request)) return Response.json({ message: "Invalid origin." }, { status: 403 });
  const length = Number(request.headers.get("content-length"));
  if (!length || length > maxFileBytes + 20000) return Response.json({ message: "File is too large." }, { status: 413 });
  let key: string | undefined;
  try {
    const form = await request.formData();
    const file = form.get("file");
    const altText = String(form.get("altText") || "").trim().slice(0, 300);
    if (!(file instanceof File) || file.size > maxFileBytes) throw new Error("Choose a file under 4 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const format = validateFile(bytes, file.type, form.get("kind") === "RESUME");
    if (format.kind === "IMAGE" && !altText) throw new Error("Add alternative text for the image.");
    key = await storeFile(bytes, file.type, format.ext);
    const asset = await getDatabase().$transaction(async tx => {
      const row = await tx.mediaAsset.create({ data: { storageKey: key!, originalName: file.name.replace(/[\\/\x00-\x1f]/g, "_").slice(0, 200),
        mimeType: file.type, sizeBytes: file.size, kind: format.kind, altText } });
      await tx.auditLog.create({ data: { administratorId: admin.id, action: "CREATE", resource: "media", resourceId: row.id } });
      return row;
    });
    revalidatePath("/admin/media");
    return Response.json({ id: asset.id });
  } catch (error) {
    if (key) { try { await removeFile(key); } catch { console.error("Media cleanup failed."); } }
    return Response.json({ message: error instanceof Error && !key ? error.message : "Upload failed." }, { status: 400 });
  }
}


export async function POST(request: Request) {
  return monitored("admin-media", () => handlePost(request));
}