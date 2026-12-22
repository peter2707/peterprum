import "server-only";
import { getDatabase } from "@/lib/database";
import { articles as development } from "@/content/development";

export async function publishedArticles() {
  if (!process.env.DATABASE_URL) {
    return process.env.NODE_ENV === "development" ? development.filter(a => a.state === "published").map(a => ({
      slug: a.slug, title: a.title, summary: "", category: a.category, tags: a.tags,
      body: a.paragraphs.join("\n\n") + (a.code ? "\n\n```ts\n" + a.code + "\n```" : ""),
    })) : [];
  }
  const rows = await getDatabase().article.findMany({
    where: { status: "PUBLISHED", OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }], include: { category: true, tags: true },
  });
  return rows.map(a => ({ slug: a.slug, title: a.title, summary: a.summary, body: a.body,
    category: a.category?.name || "General", tags: a.tags.map(t => t.name) }));
}