import { AdminContentLoading } from "@/components/admin/content-loading";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireAdministrator } from "@/lib/auth/authorize";
import { isResource, resourceConfig, defaultSettings } from "@/lib/cms/resources";
import { contentOptions, getContent, listContent } from "@/lib/cms/repository";
import { ContentEditor } from "@/components/admin/content-editor";
import { Markdown } from "@/components/portfolio/markdown";
import { RowActions } from "@/components/admin/row-actions";

type Props = { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
async function ContentWorkspace({ params, searchParams }: Props) {
  await connection();
  await requireAdministrator();
  const { resource } = await params;
  if (!isResource(resource)) notFound();
  const query = await searchParams;
  const scalar = (key: string) => typeof query[key] === "string" ? query[key] as string : "";
  const q = scalar("q").slice(0, 200);
  const status = scalar("status");
  const page = Math.max(1, Math.min(100000, Number.parseInt(scalar("page"), 10) || 1));
  const config = resourceConfig(resource);
  const { rows, total } = await listContent(resource, q, status, page, scalar("sort"));
  const edit = scalar("edit");
  const preview = scalar("preview");
  const validId = (value: string) => /^[a-zA-Z0-9_-]{1,100}$/.test(value);
  if ((edit && edit !== "new" && !validId(edit)) || (preview && !validId(preview))) notFound();
  const record = edit && edit !== "new" ? await getContent(resource, edit) : null;
  const previewRecord = preview ? await getContent(resource, preview) : null;
  if ((edit && edit !== "new" && !record) || (preview && !previewRecord)) notFound();
  const options = edit ? await contentOptions() : null;
  const initial = resource === "settings" ? { ...defaultSettings, ...(record || {}) } : record || (resource === "projects" ? { projectState: "development" } : {});
  const base = "/admin/content/" + resource;
  function pageLink(number: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (scalar("sort")) params.set("sort", scalar("sort"));
    params.set("page", String(number));
    return base + "?" + params;
  }
  const pages = Math.max(1, Math.ceil(total / 20));
  return <>
    <div className="cms-heading"><div><p className="eyebrow">Content management</p><h1>{config.label}</h1></div>
      {!edit && (!config.singleton || total === 0) && <Link className="cms-primary" href={base + "?edit=new"}>New entry</Link>}
      {edit && <Link href={base}>Back to entries</Link>}
    </div>
    {scalar("saved") && <p role="status" className="cms-notice">Entry saved.</p>}
    {scalar("deleted") && <p role="status" className="cms-notice">Entry deleted.</p>}
    {edit && options ? <ContentEditor key={resource + ":" + edit} resource={resource} record={initial} options={options} /> : <>
      {previewRecord && <section className="cms-panel"><p className="eyebrow">Entry preview</p>
        <h2>{String(previewRecord[config.search] || "Entry")}</h2>
        {config.fields.map((field) => <div className="cms-preview-field" key={field.key}><strong>{field.label}</strong>
          {field.kind === "long" ? <Markdown body={String(previewRecord[field.key] ?? "")} />
            : Array.isArray(previewRecord[field.key]) ? <ul>{(previewRecord[field.key] as unknown[]).map((item, index) => <li key={index}>{String(item)}</li>)}</ul>
            : <p className="cms-prewrap">{String(previewRecord[field.key] ?? "—")}</p>}</div>)}
        <Link href={base}>Close preview</Link></section>}
      <form className="cms-filters" action={base}>
        <input name="q" placeholder="Search entries" aria-label="Search entries" defaultValue={q} maxLength={200} />
        {config.published && <select name="status" aria-label="Publication status" defaultValue={status}>
          <option value="">All statuses</option><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option>
        </select>}
        <select name="sort" aria-label="Sort entries" defaultValue={scalar("sort") || "default"}>
          <option value="default">Default order</option><option value="asc">Name A–Z</option><option value="desc">Name Z–A</option>
        </select>
        <button>Filter</button><Link href={base}>Reset</Link>
      </form>
      <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Entry</th>{config.published && <th>Status</th>}<th>Actions</th></tr></thead>
        <tbody>{rows.map((row) => {
          const id = String(row.id);
          return <tr key={id}><td>{String((resource === "settings" && row.name) || row[config.search] || id)}</td>
            {config.published && <td><span className="cms-badge">{String(row.status)}</span></td>}
            <td><div className="cms-row-actions"><Link href={base + "?edit=" + id}>Edit</Link>
              <Link href={base + "?preview=" + id}>Preview</Link><RowActions resource={resource} id={id} ordered={config.ordered} /></div></td></tr>;
        })}</tbody></table>
        {!rows.length && <p className="cms-empty">No entries found.</p>}
      </div>
      <div className="cms-pagination"><span>{total} entries · Page {page} of {pages}</span>
        {page > 1 && <Link href={pageLink(page - 1)}>Previous</Link>}
        {page < pages && <Link href={pageLink(page + 1)}>Next</Link>}
      </div>
    </>}
  </>;
}
export default function ContentPage(props: Props) {
  return <Suspense fallback={<AdminContentLoading />}><ContentWorkspace {...props} /></Suspense>;
}
