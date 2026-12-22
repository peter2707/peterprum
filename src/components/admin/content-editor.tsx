"use client";

import { useActionState, useState } from "react";
import { Markdown } from "@/components/portfolio/markdown";
import { saveAction } from "@/app/admin/content/actions";
import { appIds, resourceConfig, type Field, type ResourceKey } from "@/lib/cms/resources";
import type { ContentOptions } from "@/lib/cms/repository";

type Row = Record<string, unknown>;
type Option = { value: string; label: string };
function choices(field: Field, options: ContentOptions): Option[] {
  if (field.source === "apps") return appIds.map((id) => ({ value: id, label: id }));
  if (field.source === "media") {
    const kind = field.key === "resumeId" ? "RESUME" : "IMAGE";
    return options.media.filter((item) => item.kind === kind);
  }
  if (field.source) return options[field.source];
  return (field.options || []).map((value) => ({ value, label: value }));
}
function FieldInput({ field, value, options }: { field: Field; value: unknown; options: ContentOptions }) {
  const string = typeof value === "string" ? value : "";
  if (field.kind === "boolean") return <label className="cms-check"><input type="checkbox" name={field.key} defaultChecked={value === true} />{field.label}</label>;
  if (field.kind === "multi" && field.source === "apps") return <fieldset className="cms-fieldset">
    <legend>{field.label}</legend><div className="cms-check-grid">{choices(field, options).map((option) =>
      <label className="cms-check" key={option.value}><input type="checkbox" name={field.key} value={option.value}
        defaultChecked={Array.isArray(value) && value.includes(option.value)} />{option.label}</label>)}</div>
  </fieldset>;
  return <label className="cms-field">{field.label}{field.required && " *"}
    {field.kind === "long" ? <textarea name={field.key} defaultValue={string} required={field.required} rows={field.key === "body" ? 14 : 4} maxLength={100000} />
      : field.kind === "list" ? <textarea name={field.key} defaultValue={Array.isArray(value) ? value.join("\n") : ""} rows={3} placeholder="One item per line" />
      : field.kind === "status" || field.kind === "select" || field.kind === "relation" || field.kind === "multi" ? (
        <select name={field.key} required={field.required} multiple={field.kind === "multi"}
          defaultValue={field.kind === "multi" ? (Array.isArray(value) ? value as string[] : []) : string || (field.kind === "status" ? "DRAFT" : field.kind === "select" ? field.options?.[0] : "")}>
          {field.kind === "status" ? <><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></>
            : <>{field.kind === "relation" && <option value="">Select an entry</option>}
              {choices(field, options).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</>}
        </select>
      ) : <input name={field.key} type={field.kind === "number" ? "number" : field.kind === "date" ? "date" : field.kind === "url" ? "url" : field.kind === "email" ? "email" : "text"}
        defaultValue={field.kind === "date" ? string.slice(0, 10) : typeof value === "number" ? value : string}
        required={field.required} min={field.kind === "number" ? 0 : undefined} max={field.kind === "number" ? 1000000 : undefined}
        maxLength={field.kind === "number" ? undefined : 500} />}
  </label>;
}

export function ContentEditor({ resource, record, options }: { resource: ResourceKey; record: Row; options: ContentOptions }) {
  const [state, action, pending] = useActionState(saveAction, { error: "" });
  const [preview, setPreview] = useState({ title: String(record.title || record.name || record.label || ""),
    body: String(record.body || record.description || record.introduction || record.summary || "") });
  return <div className="cms-editor">
    <form action={action} className="cms-editor-form" onChange={(event) => {
      const data = new FormData(event.currentTarget);
      setPreview({ title: String(data.get("title") || data.get("name") || data.get("label") || ""),
        body: String(data.get("body") || data.get("description") || data.get("introduction") || data.get("summary") || "") });
    }}>
      <input type="hidden" name="resource" value={resource} />
      {typeof record.id === "string" && <input type="hidden" name="id" value={record.id} />}
      {resourceConfig(resource).fields.map((field) => <FieldInput key={field.key} field={field} value={record[field.key]} options={options} />)}
      {state.error && <p role="alert" className="admin-error">{state.error}</p>}
      <button className="cms-primary" disabled={pending}>{pending ? "Saving…" : "Save entry"}</button>
    </form>
    <aside className="cms-panel cms-preview"><h2>Content preview</h2>
      <p className="eyebrow">Preview</p><h3>{preview.title || "Untitled entry"}</h3>
      {resource === "articles" ? <Markdown body={preview.body || "Enter content to preview it here."} /> : <p className="cms-prewrap">{preview.body || "Enter content to preview it here."}</p>}
    </aside>
  </div>;
}