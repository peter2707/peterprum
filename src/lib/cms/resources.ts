export const appIds = ["about", "projects", "earth", "experience", "education", "articles", "contact", "terminal", "files", "skills", "certifications", "resume", "system", "timeline", "music", "github", "stats"] as const;
export type Field = {
  key: string; label: string;
  kind: "text" | "long" | "list" | "date" | "url" | "email" | "number" | "boolean" | "status" | "relation" | "multi" | "select";
  required?: boolean; source?: "media" | "skillCategories" | "articleCategories" | "tags" | "apps";
  options?: string[];
};
type Resource = { label: string; model: string; search: string; ordered: boolean; published: boolean; singleton?: string; fields: Field[] };
const text = (key: string, label: string, required = false): Field => ({ key, label, kind: "text", required });
const long = (key: string, label: string, required = false): Field => ({ key, label, kind: "long", required });
const list = (key: string, label: string): Field => ({ key, label, kind: "list" });
const date = (key: string, label: string): Field => ({ key, label, kind: "date" });
const url = (key: string, label: string): Field => ({ key, label, kind: "url" });
const relation = (key: string, label: string, source: Field["source"], multi = false, required = false): Field =>
  ({ key, label, kind: multi ? "multi" : "relation", source, required });
const status: Field = { key: "status", label: "Publication status", kind: "status" };
const order: Field = { key: "sortOrder", label: "Display order", kind: "number" };
const slug = text("slug", "URL slug", true);
const common = [status, order];
const bool = (key: string, label: string): Field => ({ key, label, kind: "boolean" });

export const resources = {
  profile: { label: "Profile & resume", model: "profile", search: "name", ordered: false, published: true, singleton: "primary",
    fields: [text("name", "Name", true), long("introduction", "Introduction"), long("background", "Background"),
      list("interests", "Career interests"), { key: "email", label: "Contact email", kind: "email" },
      relation("imageId", "Profile image", "media"), relation("resumeId", "Resume PDF", "media"), status] },
  projects: { label: "Projects", model: "project", search: "title", ordered: true, published: true,
    fields: [text("title", "Title", true), slug, long("description", "Description", true), list("technologies", "Technologies"),
      long("architecture", "Architecture"), long("challenge", "Challenge"), long("solution", "Solution"),
      text("projectState", "Project status", true), url("githubUrl", "GitHub URL"), url("liveUrl", "Live URL"),
      relation("mediaIds", "Project images", "media", true), bool("featured", "Featured"), ...common] },
  education: { label: "Education", model: "education", search: "title", ordered: true, published: true,
    fields: [text("title", "Qualification", true), text("institution", "Institution", true), text("major", "Major"),
      date("startDate", "Start date"), date("endDate", "End date"), list("coursework", "Coursework"), list("achievements", "Achievements"), ...common] },
  experience: { label: "Experience", model: "experience", search: "title", ordered: true, published: true,
    fields: [text("title", "Role", true), text("organisation", "Organisation", true), date("startDate", "Start date"),
      date("endDate", "End date"), list("responsibilities", "Responsibilities"), list("achievements", "Achievements"),
      list("technologies", "Technologies"), ...common] },
  skillCategories: { label: "Skill categories", model: "skillCategory", search: "name", ordered: true, published: false,
    fields: [text("name", "Name", true), order] },
  skills: { label: "Skills", model: "skill", search: "name", ordered: true, published: true,
    fields: [text("name", "Skill", true), relation("categoryId", "Category", "skillCategories", false, true), ...common] },
  articleCategories: { label: "Article categories", model: "articleCategory", search: "name", ordered: false, published: false,
    fields: [text("name", "Name", true), slug] },
  tags: { label: "Article tags", model: "tag", search: "name", ordered: false, published: false,
    fields: [text("name", "Name", true), slug] },
  articles: { label: "Articles", model: "article", search: "title", ordered: true, published: true,
    fields: [text("title", "Title", true), slug, long("summary", "Summary"), long("body", "Markdown body", true),
      relation("categoryId", "Category", "articleCategories"), relation("tagIds", "Tags", "tags", true),
      date("publishedAt", "Publish date"), bool("featured", "Featured"), ...common] },
  certifications: { label: "Certifications", model: "certification", search: "title", ordered: true, published: true,
    fields: [text("title", "Certification", true), text("issuer", "Issuer", true), date("issuedAt", "Issue date"),
      url("credentialUrl", "Credential URL"), relation("imageId", "Certificate image", "media"), ...common] },
  timeline: { label: "Timeline", model: "timelineEvent", search: "title", ordered: true, published: true,
    fields: [text("title", "Title", true), long("description", "Description", true), text("category", "Category", true),
      date("occurredAt", "Date"), text("periodLabel", "Display period"), ...common] },
  socialLinks: { label: "Social links", model: "socialLink", search: "label", ordered: true, published: true,
    fields: [text("label", "Label", true), { key: "url", label: "URL", kind: "url", required: true }, ...common] },
  settings: { label: "Website & desktop settings", model: "siteSettings", search: "key", ordered: false, published: false, singleton: "site",
    fields: [text("name", "Website name", true), { key: "defaultTheme", label: "Default theme", kind: "select", options: ["dark", "light"] },
      { key: "wallpaper", label: "Wallpaper", kind: "select", options: ["terrain", "plain"] },
      { key: "visibleApps", label: "Visible applications", kind: "multi", source: "apps" },
      { key: "shortcuts", label: "Desktop shortcuts", kind: "multi", source: "apps" },
      text("seoTitle", "SEO title"), long("seoDescription", "SEO description"),
      bool("contactEnabled", "Enable contact"), bool("analyticsEnabled", "Enable analytics")] },
} satisfies Record<string, Resource>;

export type ResourceKey = keyof typeof resources;
export const resourceKeys = Object.keys(resources) as ResourceKey[];
export function isResource(value: string): value is ResourceKey { return Object.hasOwn(resources, value); }
export function resourceConfig(key: ResourceKey): Resource { return resources[key]; }

export const defaultSettings = {
  name: "peterprum", defaultTheme: "dark", wallpaper: "terrain",
  visibleApps: [...appIds], shortcuts: ["about", "projects", "earth", "experience", "education"],
  seoTitle: "Peter Prum | peterprum", seoDescription: "An interactive portfolio desktop built with Next.js.",
  contactEnabled: true, analyticsEnabled: false,
};
