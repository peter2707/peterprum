import type { PublicContent } from "../../content/public";
import type { WindowId } from "../desktop/window-store";

export const visitorHome = "/home/visitor";
export type VirtualNode = {
  path: string;
  name: string;
  kind: "directory" | "file";
  text?: string;
  download?: string;
  app?: WindowId;
};

export function resolvePath(input: string, cwd = visitorHome): string {
  const expanded = input === "~" ? visitorHome : input.startsWith("~/") ? visitorHome + input.slice(1) : input;
  const absolute = expanded.startsWith("/") ? expanded : `${cwd}/${expanded}`;
  const parts: string[] = [];
  for (const part of absolute.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return "/" + parts.join("/");
}

export function createFilesystem(content: PublicContent) {
  const nodes = new Map<string, VirtualNode>();
  function directory(path: string, app?: WindowId) {
    if (path !== "/") {
      const parent = path.slice(0, path.lastIndexOf("/")) || "/";
      if (!nodes.has(parent)) directory(parent);
    }
    nodes.set(path, { path, name: path.split("/").pop() || "/", kind: "directory", app });
  }
  function file(path: string, text: string, app?: WindowId, download?: string) {
    const parent = path.slice(0, path.lastIndexOf("/")) || "/";
    if (!nodes.has(parent)) directory(parent);
    nodes.set(path, { path, name: path.split("/").pop() || path, kind: "file", text, app, download });
  }
  directory("/");
  directory("/home");
  directory(visitorHome);
  const groups: [string, WindowId][] = [
    ["about", "about"], ["projects", "projects"], ["education", "education"],
    ["experience", "experience"], ["skills", "skills"], ["articles", "articles"],
    ["certifications", "certifications"], ["timeline", "timeline"], ["resume", "resume"], ["contact", "contact"],
  ];
  for (const [name, app] of groups) directory(`${visitorHome}/${name}`, app);
  const readme = (name: string, text: string, app: WindowId) => file(`${visitorHome}/${name}/README.md`, text, app);
  readme("about", `# ${content.profile.name}\n\n${content.profile.introduction}\n${content.profile.background}`, "about");
  readme("projects", "# Projects\n\n" + content.projects.map((p) => p.title).join("\n"), "projects");
  for (const p of content.projects) file(`${visitorHome}/projects/${p.slug}.md`,
    `# ${p.title}\n\n${p.description}\n\n## Architecture\n${p.architecture}\n\n## Challenge\n${p.challenge}\n\n## Solution\n${p.solution}`, "projects");
  readme("education", "# Education\n\n" + (content.education.map((e) => `${e.title} · ${e.institution} · ${e.period}`).join("\n") || "No entries added yet."), "education");
  readme("experience", "# Experience\n\n" + (content.experience.map((e) => `${e.title} · ${e.organisation} · ${e.period}`).join("\n") || "No entries added yet."), "experience");
  readme("skills", "# Skills\n\n" + content.skillCategories.map((s) => `${s.name}: ${s.skills.join(", ") || "Not added"}`).join("\n"), "skills");
  readme("articles", "# Articles\n\n" + content.articles.filter((a) => a.state === "published").map((a) => a.title).join("\n"), "articles");
  for (const a of content.articles.filter((entry) => entry.state === "published"))
    file(`${visitorHome}/articles/${a.slug}.md`, `# ${a.title}\n\n${a.body}`, "articles");
  readme("certifications", "# Certifications\n\n" + (content.certifications.map((c) => `${c.title} · ${c.issuer} · ${c.date}`).join("\n") || "No entries added yet."), "certifications");
  readme("timeline", "# Timeline\n\n" + content.timeline.map((e) => `${e.period} · ${e.title}\n${e.description}`).join("\n\n"), "timeline");
  readme("resume", "# Resume\n\nDownload resume.pdf when a resume has been published.", "resume");
  if (content.profile.resume) file(`${visitorHome}/resume/resume.pdf`, "", "resume", content.profile.resume);
  readme("contact", "# Contact\n\n" + (content.profile.email || "Contact details have not been added yet.") + "\n" + content.profile.socials.map((link) => `${link.label} | ${link.url}`).join("\n"), "contact");
  const children = new Map<string, VirtualNode[]>();
  for (const node of nodes.values()) {
    if (node.path === "/") continue;
    const parent = node.path.slice(0, node.path.lastIndexOf("/")) || "/";
    const entries = children.get(parent) ?? [];
    entries.push(node); children.set(parent, entries);
  }
  for (const entries of children.values()) entries.sort((a, b) => a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "directory" ? -1 : 1);
  return {
    virtualFiles: nodes,
    getNode: (path: string, cwd = visitorHome) => nodes.get(resolvePath(path, cwd)),
    childrenOf: (path: string): VirtualNode[] => children.get(resolvePath(path)) ?? [],
  };
}

export type VirtualFilesystem = ReturnType<typeof createFilesystem>;
export function displayPath(path: string) {
  return path === visitorHome || path.startsWith(visitorHome + "/") ? "~" + path.slice(visitorHome.length) : path;
}