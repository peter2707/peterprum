import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdministrator } from "@/lib/auth/authorize";
import { getDatabase } from "@/lib/database";
import { AdminShell } from "@/components/admin/shell";
import { MediaUpload } from "@/components/admin/media-upload";
import { updateAlt, deleteMedia } from "./actions";

async function MediaLibrary() {
  await connection();
  const admin = await requireAdministrator();
  const assets = await getDatabase().mediaAsset.findMany({ orderBy: { createdAt: "desc" },
    include: { _count: { select: { profileImages: true, profileResumes: true, projectMedia: true, certifications: true } } } });
  return <AdminShell email={admin.email} section="media">
    <div className="cms-heading"><h1>Media library</h1></div><MediaUpload />
    <div className="cms-columns">{assets.map(asset => {
      const used = Object.values(asset._count).reduce((a, b) => a + b, 0);
      const url = "/media/" + asset.id;
      return <section className="cms-panel" key={asset.id}>
        {asset.kind === "IMAGE" && <Image className="media-preview" src={url} alt={asset.altText || asset.originalName} width={320} height={180} unoptimized />}
        <h2>{asset.originalName}</h2><p>{asset.kind} · {Math.ceil(asset.sizeBytes / 1024)} KB · {used} references</p>
        <a href={url} target="_blank" rel="noreferrer">Preview file</a>
        <form action={updateAlt} className="cms-form"><input type="hidden" name="id" value={asset.id} />
          <label>Alternative text <input name="altText" defaultValue={asset.altText} maxLength={300} /></label><button>Save</button></form>
        {!used && <form action={deleteMedia}><input type="hidden" name="id" value={asset.id} />
          <label><input type="checkbox" name="confirmed" value="yes" required /> Confirm deletion</label> <button>Delete</button></form>}
      </section>;
    })}</div>{!assets.length && <p>No media uploaded yet.</p>}
  </AdminShell>;
}
export default function MediaPage() {
  return <Suspense fallback={<main>Loading media…</main>}><MediaLibrary /></Suspense>;
}
