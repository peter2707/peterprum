import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { put, del } from "@vercel/blob";
import { readFile } from "node:fs/promises";
import { portfolioProjects } from "../prisma/portfolio-content";
import { resumeHighlights } from "../src/content/resume-highlights";

const screenshotSlugs = new Set(["ecommerce-chatbot", "cest-la-vie", "bananagrams", "employee-booking-system", "expense-tracker-ios",
  "inspire-discord-bot", "job-match", "qwirkle-cpp", "social-network-analysis", "hiv-self-testing-platform"]);
const date = (value: string) => new Date(value + "-01T00:00:00.000Z");

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !process.argv.includes("--apply")) throw new Error("DATABASE_URL and --apply are required.");
  const host = new URL(url).hostname;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(host);
  if (!local && !process.argv.includes("--production")) throw new Error("Remote seeding requires --production.");
  if (!local && !process.env.BLOB_READ_WRITE_TOKEN) throw new Error("Blob credentials are required.");
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  let created = 0;
  let skipped = 0;
  try {
    const profile = await db.profile.findUnique({ where: { key: "primary" } });
    if (profile) {
      const introduction = "Software developer and IT professional building web, mobile and data-driven applications.";
      const background = "My work spans full-stack development, interactive interfaces and cloud-focused systems. I enjoy turning complex requirements into maintainable applications and clear user experiences.";
      await db.profile.update({ where: { id: profile.id }, data: {
        ...(!profile.introduction || profile.introduction === "Welcome to my portfolio workspace." ? { introduction } : {}),
        ...(!profile.background ? { background } : {}),
      } });
    }
    for (const [sortOrder, project] of portfolioProjects.entries()) {
      const existing = await db.project.findUnique({ where: { slug: project.slug }, include: { media: { include: { media: true } } } });
      if (existing) {
        if (screenshotSlugs.has(project.slug) && !existing.media.some(item => item.media.altText.startsWith("Application screenshot"))) {
          const bytes = await readFile("public/uploads/project-screenshots/" + project.slug + ".webp");
          const blob = await put("portfolio/" + project.slug + "-screenshot.webp", bytes, { access: "public", contentType: "image/webp", addRandomSuffix: true });
          try {
            const nextOrder = Math.max(-1, ...existing.media.map(item => item.sortOrder)) + 1;
            await db.project.update({ where: { id: existing.id }, data: { media: { create: {
              sortOrder: nextOrder, media: { create: { storageKey: blob.url, originalName: project.slug + "-screenshot.webp",
                mimeType: "image/webp", sizeBytes: bytes.length, kind: "IMAGE",
                altText: "Application screenshot for " + project.title + (["ecommerce-chatbot", "cest-la-vie"].includes(project.slug) ? " (local preview)" : "") } },
            } } } });
          } catch (error) { await del(blob.url).catch(() => {}); throw error; }
        }
        skipped++;
        continue;
      }
      const uploaded: { url: string; name: string; size: number; alt: string }[] = [];
      try {
        const files = [{ folder: "project-covers", alt: "Concept illustration for " + project.title },
          ...(screenshotSlugs.has(project.slug) ? [{ folder: "project-screenshots", alt: "Application screenshot for " + project.title + (["ecommerce-chatbot", "cest-la-vie"].includes(project.slug) ? " (local preview)" : "") }] : [])];
        for (const file of files) {
          const name = project.slug + "-" + file.folder + ".webp";
          const bytes = await readFile("public/uploads/" + file.folder + "/" + project.slug + ".webp");
          const blob = await put("portfolio/" + name, bytes, { access: "public", contentType: "image/webp", addRandomSuffix: true });
          uploaded.push({ url: blob.url, name, size: bytes.length, alt: file.alt });
        }
        await db.project.create({ data: {
          slug: project.slug, title: project.title, description: project.description,
          technologies: [...project.technologies], architecture: project.architecture,
          challenge: project.challenge, solution: project.solution, githubUrl: project.githubUrl,
          featured: project.featured, projectState: "completed", sortOrder,
          status: "draft" in project && project.draft ? "DRAFT" : "PUBLISHED",
          media: { create: uploaded.map((asset, index) => ({ sortOrder: index, media: { create: {
            storageKey: asset.url, originalName: asset.name, mimeType: "image/webp", sizeBytes: asset.size,
            altText: asset.alt, kind: "IMAGE",
          } } })) },
        } });
        created++;
      } catch (error) {
        await Promise.allSettled(uploaded.map(asset => del(asset.url)));
        throw error;
      }
    }
    const education = [
      { title: "Master of Information Technology in Cloud Computing", institution: "Swinburne University", start: "2022-07", end: "2024-12" },
      { title: "Bachelor of Information Technology in Software Engineering", institution: "RMIT University", start: "2019-03", end: "2021-12" },
      { title: "Diploma in Information and Communication Technology", institution: "Central Queensland University", start: "2018-03", end: "2019-11" },
    ];
    for (const [sortOrder, e] of education.entries()) {
      if (!await db.education.findFirst({ where: { title: e.title, institution: e.institution } }))
        await db.education.create({ data: { title: e.title, institution: e.institution, major: "",
          startDate: date(e.start), endDate: date(e.end), coursework: [], achievements: [], status: "PUBLISHED", sortOrder } });
    }
    const experience = [
      { ...resumeHighlights.experience[0], start: "2025-01", end: null },
      { ...resumeHighlights.experience[1], start: "2023-03", end: "2026-07" },
      { ...resumeHighlights.experience[2], start: "2020-06", end: "2022-07" },
    ];
    for (const [sortOrder, e] of experience.entries()) {
      if (!await db.experience.findFirst({ where: { title: e.title, organisation: e.organisation } }))
        await db.experience.create({ data: { title: e.title, organisation: e.organisation,
          startDate: date(e.start), endDate: e.end ? date(e.end) : null, responsibilities: [e.description],
          achievements: [], technologies: [], status: "PUBLISHED", sortOrder } });
    }
    const certifications = [
      { title: "Google Cybersecurity Professional Certificate", issuer: "Google", month: "2024-06" },
      { title: "Foundational C# Certification", issuer: "Microsoft", month: "2024-03" },
    ];
    for (const [sortOrder, c] of certifications.entries()) {
      if (!await db.certification.findFirst({ where: { title: c.title, issuer: c.issuer } }))
        await db.certification.create({ data: { title: c.title, issuer: c.issuer, issuedAt: date(c.month), status: "PUBLISHED", sortOrder } });
    }
    for (const [sortOrder, group] of resumeHighlights.skills.entries()) {
      const category = await db.skillCategory.upsert({ where: { name: group.name }, update: {}, create: { name: group.name, sortOrder } });
      await db.skill.createMany({ data: group.skills.map((name, index) => ({ name, categoryId: category.id, status: "PUBLISHED", sortOrder: index })), skipDuplicates: true });
    }
    console.log("Portfolio seed complete. Projects created:", created, "existing projects preserved:", skipped);
  } finally { await db.$disconnect(); }
}
main().catch(() => { console.error("Portfolio seed failed. Check configuration and database availability. Existing records are preserved."); process.exitCode = 1; });
