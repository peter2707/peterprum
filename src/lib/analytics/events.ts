import { z } from "zod";
import { appIds } from "@/lib/cms/resources";

export const clientKinds = ["PAGE_VIEW", "APP_OPEN", "PROJECT_VIEW", "ARTICLE_VIEW", "RESUME_DOWNLOAD", "SOCIAL_CLICK", "TERMINAL_CATEGORY"] as const;
export type ClientKind = typeof clientKinds[number];
export const terminalCategories = ["navigation", "content", "system", "help", "other"] as const;
export const eventSchema = z.object({
  kind: z.enum(clientKinds),
  subject: z.string().max(100).optional(),
  device: z.enum(["mobile", "tablet", "desktop"]).optional(),
  referrerHost: z.string().max(253).optional(),
}).strict();

export function validSubject(kind: ClientKind, subject?: string) {
  if (kind === "PAGE_VIEW") return !!subject && ["desktop", "articles", "article"].includes(subject);
  if (kind === "APP_OPEN") return !!subject && (appIds as readonly string[]).includes(subject);
  if (kind === "TERMINAL_CATEGORY") return !!subject && (terminalCategories as readonly string[]).includes(subject);
  if (kind === "PROJECT_VIEW" || kind === "ARTICLE_VIEW") return !!subject && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(subject);
  return subject === undefined;
}

export function commandCategory(command: string): typeof terminalCategories[number] {
  if (["ls", "cd", "pwd", "tree", "open", "search"].includes(command)) return "navigation";
  if (["about", "projects", "education", "experience", "skills", "articles", "certifications", "resume", "contact", "github", "linkedin", "socials", "cat"].includes(command)) return "content";
  if (["whoami", "hostname", "date", "theme", "neofetch", "clear", "exit"].includes(command)) return "system";
  if (["help", "man"].includes(command)) return "help";
  return "other";
}

export function safeReferrer(value?: string) {
  if (!value) return undefined;
  const host = value.toLowerCase().replace(/\.$/, "");
  return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host) ? host : undefined;
}