import "dotenv/config";
import { stat } from "node:fs/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { profile, projects, articles, skillCategories, timeline } from "../src/content/development";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for development seeding.");
  const hostname = new URL(url).hostname;
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
    throw new Error("Development seeds only run against a local database outside production.");
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await db.$transaction(async (tx) => {
      const resume = await tx.mediaAsset.upsert({
        where: { storageKey: "/documents/peter-prum-resume.pdf" }, update: {},
        create: { storageKey: "/documents/peter-prum-resume.pdf", originalName: "peter-prum-resume.pdf",
          mimeType: "application/pdf", sizeBytes: (await stat("public/documents/peter-prum-resume.pdf")).size, kind: "RESUME" },
      });
      await tx.profile.upsert({
        where: { key: "primary" }, update: {},
        create: { key: "primary", name: profile.name, introduction: profile.introduction,
          background: profile.background, interests: profile.interests, resumeId: resume.id, status: "PUBLISHED" },
      });
      for (const [sortOrder, project] of projects.entries()) {
        await tx.project.upsert({
          where: { slug: project.slug }, update: {},
          create: { slug: project.slug, title: project.title, description: project.description,
            technologies: project.technologies, architecture: project.architecture,
            challenge: project.challenge, solution: project.solution, projectState: "development",
            featured: project.featured, status: "PUBLISHED", sortOrder },
        });
      }
      for (const [sortOrder, article] of articles.entries()) {
        if (article.state !== "published") continue;
        const category = await tx.articleCategory.upsert({
          where: { name: article.category }, update: {},
          create: { name: article.category, slug: article.category.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
        });
        const body = [...article.paragraphs, ...(article.code ? [`\`\`\`ts\n${article.code}\n\`\`\``] : [])].join("\n\n");
        await tx.article.upsert({
          where: { slug: article.slug }, update: {},
          create: { slug: article.slug, title: article.title, summary: article.paragraphs[0] || "",
            body, categoryId: category.id, status: "PUBLISHED", sortOrder,
            tags: { connectOrCreate: article.tags.map((name) => ({
              where: { name }, create: { name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
            })) } },
        });
      }
      for (const [sortOrder, group] of skillCategories.entries()) {
        const category = await tx.skillCategory.upsert({
          where: { name: group.name }, update: {}, create: { name: group.name, sortOrder },
        });
        if (group.skills.length) await tx.skill.createMany({
          data: group.skills.map((name, index) => ({ name, categoryId: category.id, status: "PUBLISHED", sortOrder: index })),
          skipDuplicates: true,
        });
      }
      for (const [sortOrder, event] of timeline.entries()) {
        const existing = await tx.timelineEvent.findFirst({ where: { title: event.title, periodLabel: event.period } });
        if (!existing) await tx.timelineEvent.create({ data: {
          title: event.title, description: event.description, category: event.category,
          periodLabel: event.period, status: "PUBLISHED", sortOrder,
        } });
      }
      await tx.siteSettings.upsert({
        where: { key: "site" }, update: {},
        create: { key: "site", values: { name: "peter-port", defaultTheme: "dark", developmentSeed: true } },
      });
    });
    console.log("Development seed completed. No administrators or credentials were created.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exitCode = 1;
});
