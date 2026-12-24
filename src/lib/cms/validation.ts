import { z } from "zod";
import { appIds, defaultSettings, resourceConfig, type Field, type ResourceKey } from "./resources";

const stringValue = z.string().trim().max(100_000);
const identifier = z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
function validUrl(value: string) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password; }
  catch { return false; }
}
function readField(field: Field, form: FormData): unknown {
  const raw = form.get(field.key);
  const value = typeof raw === "string" ? raw.trim() : "";
  if (field.kind === "boolean") return raw === "on" || raw === "true";
  if (field.kind === "number") return z.coerce.number().int().min(0).max(1_000_000).parse(value || 0);
  if (field.kind === "list") return z.array(z.string().min(1).max(500)).max(100)
    .parse([...new Set(value.split(/[\n,]/).map((part) => part.trim()).filter(Boolean))]);
  if (field.kind === "multi") {
    const values = z.array(identifier).max(100).parse([...new Set(form.getAll(field.key).filter((item): item is string => typeof item === "string"))]);
    if (field.source === "apps") z.array(z.enum(appIds)).parse(values);
    return values;
  }
  if (field.kind === "relation") return value ? identifier.parse(value) : field.required ? identifier.parse("") : null;
  if (field.kind === "status") return z.enum(["DRAFT", "PUBLISHED"]).parse(value);
  if (field.kind === "select") return z.enum(field.options as [string, ...string[]]).parse(value);
  if (field.kind === "date") return value ? z.iso.date().parse(value) : null;
  if (field.kind === "url") return value ? z.string().max(2048).refine(validUrl, "Enter a valid HTTP or HTTPS URL.").parse(value) : field.required ? z.never().parse(value) : null;
  if (field.kind === "email") return value ? z.email().max(254).parse(value) : null;
  const result = stringValue.max(field.kind === "long" ? 100_000 : 500).parse(value);
  if (field.required && !result) throw new Error(field.label + " is required.");
  if (field.key === "slug" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result)) throw new Error("Use lowercase letters, numbers and hyphens for slugs.");
  return result;
}

export function parseContentForm(resource: ResourceKey, form: FormData) {
  const config = resourceConfig(resource);
  const data: Record<string, unknown> = {};
  for (const field of config.fields) {
    try { data[field.key] = readField(field, form); }
    catch (error) { throw new Error(field.label + ": " + (error instanceof Error ? error.message.split("\n")[0] : "Invalid value.")); }
  }
  if (typeof data.startDate === "string" && typeof data.endDate === "string" && data.endDate < data.startDate)
    throw new Error("End date must follow the start date.");
  if (resource === "settings") {
    const visible = data.visibleApps as string[];
    if ((data.shortcuts as string[]).some((id) => !visible.includes(id))) throw new Error("Shortcuts must be visible applications.");
  }
  return data;
}

export function initialSettings() { return { ...defaultSettings }; }
export function parseId(value: unknown) { return identifier.parse(value); }

export const siteSettingsSchema = z.object({
  name: z.string().min(1).max(100),
  defaultTheme: z.enum(["dark", "light"]),
  wallpaper: z.enum(["terrain", "plain"]),
  visibleApps: z.array(z.enum(appIds)).max(appIds.length),
  shortcuts: z.array(z.enum(appIds)).max(appIds.length),
  seoTitle: z.string().max(200),
  seoDescription: z.string().max(500),
  contactEnabled: z.boolean(),
  analyticsEnabled: z.boolean(),
});
export function readSiteSettings(value: unknown) {
  const input = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const parsed = siteSettingsSchema.safeParse({ ...defaultSettings, ...input });
  if (!parsed.success) return defaultSettings;
  return {
    ...parsed.data,
    visibleApps: [...new Set([...parsed.data.visibleApps, "earth" as const])],
    shortcuts: [...new Set([...parsed.data.shortcuts, "earth" as const])],
  };
}
