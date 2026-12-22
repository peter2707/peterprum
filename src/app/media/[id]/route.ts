import { getDatabase } from "@/lib/database";
import { isPublicBlob, readLocal } from "@/lib/media/files";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{20,40}$/.test(id)) return new Response(null, { status: 404 });
  const asset = await getDatabase().mediaAsset.findUnique({ where: { id } });
  if (!asset) return new Response(null, { status: 404 });
  if (/^\/(documents|uploads|media)\/[a-zA-Z0-9_./-]+$/.test(asset.storageKey) && !asset.storageKey.includes(".."))
    return Response.redirect(new URL(asset.storageKey, request.url), 307);
  if (isPublicBlob(asset.storageKey)) return Response.redirect(asset.storageKey, 307);
  if (!asset.storageKey.startsWith("local/")) return new Response(null, { status: 404 });
  try {
    const bytes = await readLocal(asset.storageKey);
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": asset.mimeType,
      "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=60" } });
  } catch { return new Response(null, { status: 404 }); }
}