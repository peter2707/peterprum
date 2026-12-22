import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { put, del } from "@vercel/blob";

export const maxFileBytes = 4 * 1024 * 1024;
const directory = path.join(process.cwd(), ".local-media");
const formats = {
  "image/png": { ext: "png", kind: "IMAGE" },
  "image/jpeg": { ext: "jpg", kind: "IMAGE" },
  "image/webp": { ext: "webp", kind: "IMAGE" },
  "application/pdf": { ext: "pdf", kind: "DOCUMENT" },
} as const;

export function validateFile(bytes: Uint8Array, mime: string, resume: boolean) {
  if (!Object.hasOwn(formats, mime) || !bytes.length || bytes.length > maxFileBytes) throw new Error("Unsupported file or size.");
  const format = formats[mime as keyof typeof formats];
  const b = Buffer.from(bytes);
  const valid = mime === "image/png" ? b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : mime === "image/jpeg" ? b[0] === 255 && b[1] === 216 && b[2] === 255
    : mime === "image/webp" ? b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"
    : b.toString("ascii", 0, 5) === "%PDF-";
  if (!valid || (resume && mime !== "application/pdf")) throw new Error("File contents do not match the selected type.");
  return { ext: format.ext, kind: resume ? "RESUME" as const : format.kind };
}

function localPath(key: string) {
  if (!/^local\/[a-f0-9-]{36}\.(png|jpg|webp|pdf)$/.test(key)) throw new Error("Invalid storage key.");
  return path.join(directory, key.slice(6));
}
export function isPublicBlob(key: string) {
  try { const url = new URL(key); return url.protocol === "https:" && /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(url.hostname); }
  catch { return false; }
}
export async function storeFile(bytes: Uint8Array, mime: string, ext: string) {
  const name = randomUUID() + "." + ext;
  const provider = process.env.MEDIA_STORAGE || (process.env.NODE_ENV === "production" ? "blob" : "local");
  if (provider === "blob") {
    const blob = await put("portfolio/" + name, Buffer.from(bytes), { access: "public", contentType: mime });
    return blob.url;
  }
  if (provider !== "local" || process.env.VERCEL === "1") throw new Error("Invalid media storage configuration.");
  const key = "local/" + name;
  await mkdir(directory, { recursive: true });
  await writeFile(localPath(key), bytes, { flag: "wx" });
  return key;
}
export async function readLocal(key: string) { return readFile(localPath(key)); }
export async function removeFile(key: string) {
  if (key.startsWith("local/")) await unlink(localPath(key));
  else if (isPublicBlob(key)) await del(key);
  else throw new Error("Unknown storage key.");
}