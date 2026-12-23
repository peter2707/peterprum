import "server-only";
import { getDatabase } from "@/lib/database";
import { readSiteSettings } from "@/lib/cms/validation";
import { emptyContent, type PublicContent } from "@/content/public";

function publicAsset(asset?: { id: string; storageKey: string } | null) {
  const key = asset?.storageKey;
  if (key && (key.startsWith("local/") || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(key))) return "/media/" + asset!.id;
  if (!key || !/^\/(documents|uploads|media)\/[a-zA-Z0-9_./-]+$/.test(key) || key.includes("..")) return "";
  return key;
}
function publicLink(url?: string | null) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed.toString() : "";
  } catch { return ""; }
}
function period(start: Date | null, end: Date | null) {
  const year = (date: Date) => String(date.getUTCFullYear());
  return start ? `${year(start)} – ${end ? year(end) : "Present"}` : end ? year(end) : "";
}
export async function getPublicContent(): Promise<PublicContent> {
  const db = getDatabase();
  const [profile, socials, projects, education, experience, certifications, skills, articles, timeline, settings] = await Promise.all([
    db.profile.findFirst({ where: { key: "primary", status: "PUBLISHED" }, include: { image: true, resume: true } }),
    db.socialLink.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" } }),
    db.project.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      include: { media: { orderBy: { sortOrder: "asc" }, include: { media: true } } } }),
    db.education.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" } }),
    db.experience.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" } }),
    db.certification.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, include: { image: true } }),
    db.skillCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { skills: { where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" } } } }),
    db.article.findMany({ where: { status: "PUBLISHED", OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] },
      orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }], include: { category: true, tags: true } }),
    db.timelineEvent.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { occurredAt: "desc" }] }),
    db.siteSettings.findUnique({ where: { key: "site" } }),
  ]);
  const site = readSiteSettings(settings?.values);
  return {
    settings: site,
    profile: profile ? {
      name: profile.name, introduction: profile.introduction, background: profile.background,
      interests: profile.interests, email: site.contactEnabled ? profile.email || "" : "",
      image: profile.image?.kind === "IMAGE" ? publicAsset(profile.image) : "",
      resume: profile.resume?.kind === "RESUME" ? publicAsset(profile.resume) : "",
      socials: socials.map((link) => ({ label: link.label, url: publicLink(link.url) })).filter((link) => link.url),
    } : { ...emptyContent.profile, socials: socials.map((link) => ({ label: link.label, url: publicLink(link.url) })).filter((link) => link.url) },
    projects: projects.map((p) => ({ slug: p.slug, title: p.title, description: p.description,
      technologies: p.technologies, status: p.projectState, featured: p.featured, architecture: p.architecture,
      challenge: p.challenge, solution: p.solution, github: publicLink(p.githubUrl), live: publicLink(p.liveUrl),
      screenshot: publicAsset(p.media.find((m) => m.media.kind === "IMAGE")?.media),
      images: p.media.filter(m => m.media.kind === "IMAGE").map(m => ({
        src: publicAsset(m.media), alt: m.media.altText || "Project image for " + p.title,
      })).filter(image => image.src).sort((a, b) => Number(b.alt.startsWith("Application screenshot")) - Number(a.alt.startsWith("Application screenshot"))) })),
    education: education.map((e) => ({ title: e.title, institution: e.institution, major: e.major,
      period: period(e.startDate, e.endDate), coursework: e.coursework, achievements: e.achievements })),
    experience: experience.map((e) => ({ title: e.title, organisation: e.organisation, period: period(e.startDate, e.endDate),
      responsibilities: e.responsibilities, achievements: e.achievements, technologies: e.technologies })),
    certifications: certifications.map((c) => ({ title: c.title, issuer: c.issuer,
      date: c.issuedAt ? c.issuedAt.getUTCDate() === 1 ? c.issuedAt.toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" }) : c.issuedAt.toISOString().slice(0, 10) : "", url: publicLink(c.credentialUrl), image: publicAsset(c.image) })),
    skillCategories: skills.map((group) => ({ name: group.name, skills: group.skills.map((skill) => skill.name) })).filter((group) => group.skills.length),
    articles: articles.map((a) => ({ slug: a.slug, title: a.title, category: a.category?.name || "General",
      tags: a.tags.map((tag) => tag.name), state: "published", body: a.body })),
    timeline: timeline.map((event) => ({ title: event.title, description: event.description, category: event.category,
      period: event.periodLabel || (event.occurredAt ? event.occurredAt.toISOString().slice(0, 10) : "") })),
  };
}