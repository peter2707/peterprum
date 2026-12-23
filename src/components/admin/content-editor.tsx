"use client";

import { useActionState, useState } from "react";
import { Markdown } from "@/components/portfolio/markdown";
import { RichTextEditor } from "./rich-text-editor";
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
function FieldInput({ field, value, options, textValue, onTextChange }: { field: Field; value: unknown; options: ContentOptions; textValue: string; onTextChange: (value: string) => void }) {
  const string = typeof value === "string" ? value : "";
  if (field.kind === "long") return <div className="cms-field"><RichTextEditor name={field.key} label={field.label} value={textValue} required={field.required} onChange={onTextChange} /></div>;
  if (field.kind === "boolean") return <label className="cms-check"><input type="checkbox" name={field.key} defaultChecked={value === true} />{field.label}</label>;
  if (field.kind === "multi" && field.source === "apps") return <fieldset className="cms-fieldset">
    <legend>{field.label}</legend><div className="cms-check-grid">{choices(field, options).map((option) =>
      <label className="cms-check" key={option.value}><input type="checkbox" name={field.key} value={option.value}
        defaultChecked={Array.isArray(value) && value.includes(option.value)} />{option.label}</label>)}</div>
  </fieldset>;
  return <label className="cms-field">{field.label}{field.required && " *"}
    {field.kind === "list" ? <textarea name={field.key} value={textValue} onChange={event => onTextChange(event.target.value)} rows={3} placeholder="One item per line" />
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
  const fields = resourceConfig(resource).fields;
  const editable = fields.filter(field => field.kind === "long" || field.kind === "list");
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(
    fields.map(field => [field.key, Array.isArray(record[field.key]) ? (record[field.key] as unknown[]).join("\n") : String(record[field.key] ?? "")])
  ));
  const [selected, setSelected] = useState(() => editable.find(field => ["body", "description", "introduction"].includes(field.key))?.key || editable[0]?.key || "");
  const selectedField = editable.find(field => field.key === selected);
  const details = fields.filter(field => !["long", "list", "boolean", "status", "number"].includes(field.kind)
    && !["title", "name", "label", "slug"].includes(field.key) && values[field.key]);
  function detailValue(field: Field) {
    const value = values[field.key];
    if (field.kind === "date") return value.slice(0, 10);
    if (field.kind === "relation") return choices(field, options).find(option => option.value === value)?.label || value;
    return value;
  }
  function update(key: string, value: string) {
    setValues(previous => ({ ...previous, [key]: value }));
  }
  return <div className="cms-editor">
    <form action={action} className="cms-editor-form" onFocusCapture={event => {
      const target = event.target;
      if ((target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) && editable.some(field => field.key === target.name)) setSelected(target.name);
    }} onChange={event => {
      const target = event.target;
      if (target.name && (target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) update(target.name, target.value);
    }}>
      <input type="hidden" name="resource" value={resource} />
      {typeof record.id === "string" && <input type="hidden" name="id" value={record.id} />}
      {fields.map(field => <FieldInput key={field.key} field={field} value={record[field.key]} options={options} textValue={values[field.key] || ""} onTextChange={value => update(field.key, value)} />)}
      {state.error && <p role="alert" className="admin-error">{state.error}</p>}
      <button className="cms-primary" disabled={pending}>{pending ? "Saving…" : "Save entry"}</button>
    </form>
    <aside className="cms-panel cms-preview"><h2>Content preview</h2>
      <p className="eyebrow">Live preview</p><h3>{values.title || values.name || values.label || "Untitled entry"}</h3>
      {editable.length > 0 ? <>
        <label className="cms-field">Preview field
          <select value={selected} onChange={event => setSelected(event.target.value)}>
            {editable.map(field => <option key={field.key} value={field.key}>{field.label}</option>)}
          </select>
        </label>
        {values[selected] ? selectedField?.kind === "list"
          ? <ul>{values[selected].split(/\n|,/).filter(Boolean).map((item, index) => <li key={index}>{item.trim()}</li>)}</ul>
          : <Markdown body={values[selected]} /> : <p>Enter content to preview it here.</p>}
      </> : null}
      {details.length > 0 && <dl className="cms-preview-details">{details.map(field =>
        <div key={field.key}><dt>{field.label}</dt><dd>{detailValue(field)}</dd></div>)}</dl>}
    </aside>
  </div>;
}
