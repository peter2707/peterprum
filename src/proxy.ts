import { NextResponse, type NextRequest } from "next/server";
import { getDatabase } from "@/lib/database";
import { articles, projects } from "@/content/development";

function missing(status = 404) {
  const body = status === 404
    ? '<!doctype html><html lang="en"><title>Page not found</title><main><h1>Page not found</h1><p><a href="/">Return to the portfolio</a></p></main></html>'
    : '<!doctype html><html lang="en"><title>Unavailable</title><main><h1>Content temporarily unavailable</h1></main></html>';
  return new NextResponse(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } });
}

export async function proxy(request: NextRequest) {
  const parts = request.nextUrl.pathname.split("/").filter(Boolean);
  const [section, slug] = parts;
  if (parts.length !== 2 || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return missing();
  try {
    if (!process.env.DATABASE_URL) {
      const exists = process.env.NODE_ENV === "development" &&
        (section === "projects" ? projects.some(p => p.slug === slug) : articles.some(a => a.slug === slug && a.state === "published"));
      return exists ? NextResponse.next() : missing();
    }
    const db = getDatabase();
    const entry = section === "projects"
      ? await db.project.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true } })
      : await db.article.findFirst({ where: { slug, status: "PUBLISHED",
        OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] }, select: { id: true } });
    return entry ? NextResponse.next() : missing();
  } catch { return missing(503); }
}

export const config = { matcher: ["/projects/:slug", "/articles/:slug"] };