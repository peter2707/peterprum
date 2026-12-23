"use client";

import { useRef } from "react";
import { Bold, Italic, Heading2, List, ListOrdered, Link, Code } from "lucide-react";

const tools = [
  { label: "Bold", icon: Bold, before: "**", after: "**", sample: "bold text" },
  { label: "Italic", icon: Italic, before: "_", after: "_", sample: "italic text" },
  { label: "Heading", icon: Heading2, before: "\n## ", after: "\n", sample: "Heading" },
  { label: "Bulleted list", icon: List, before: "\n- ", after: "\n", sample: "List item" },
  { label: "Numbered list", icon: ListOrdered, before: "\n1. ", after: "\n", sample: "List item" },
  { label: "Link", icon: Link, before: "[", after: "](https://example.com)", sample: "Link text" },
  { label: "Code", icon: Code, before: "`", after: "`", sample: "code" },
];

export function RichTextEditor({ name, label, value, required, onChange }: {
  name: string; label: string; value: string; required?: boolean; onChange: (value: string) => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  function format(tool: typeof tools[number]) {
    const area = input.current;
    if (!area) return;
    const start = area.selectionStart, end = area.selectionEnd;
    const selected = value.slice(start, end) || tool.sample;
    const next = value.slice(0, start) + tool.before + selected + tool.after + value.slice(end);
    if (next.length > 100000) return;
    onChange(next);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + tool.before.length, start + tool.before.length + selected.length);
    });
  }
  return <div className="cms-rich-editor">
    <label htmlFor={"cms-field-" + name}>{label}{required && " *"}</label>
    <div className="cms-rich-toolbar" role="toolbar" aria-label={label + " formatting"}>
      {tools.map(tool => <button key={tool.label} type="button" title={tool.label} aria-label={tool.label}
        onMouseDown={event => event.preventDefault()} onClick={() => format(tool)}><tool.icon size={16} /></button>)}
    </div>
    <textarea ref={input} id={"cms-field-" + name} name={name} value={value} required={required}
      onChange={event => onChange(event.target.value)} rows={name === "body" ? 14 : 5} maxLength={100000} />
    <small>Formatting uses Markdown. The preview updates as you type.</small>
  </div>;
}
