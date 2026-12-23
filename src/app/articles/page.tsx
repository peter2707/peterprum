import { LoadingScreen } from "@/components/loading-screen";
import { PublicPage } from "@/components/public/site";
import { pageMetadata } from "@/lib/seo";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { analyticsEnabled } from "@/lib/analytics/server";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { publishedArticles } from "@/lib/content/articles";
import { markdownText } from "@/lib/content/markdown-text";
import { readingMinutes } from "@/components/portfolio/markdown";

export async function generateMetadata() {
  await connection();
  return pageMetadata("Articles | Peter Prum", "Technical articles and writing.", "/articles");
}

async function ArticleList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.slice(0, 200) : "";
  const category = typeof params.category === "string" ? params.category : "";
  const all = await publishedArticles();
  const results = all.filter(a => (!category || a.category === category) &&
    [a.title, a.summary, a.category, ...a.tags].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  return <PublicPage><AnalyticsTracker enabled={await analyticsEnabled()} page="articles" /><Link href="/">← Portfolio desktop</Link>
    <h1>Articles</h1>
    <form className="portfolio-filters"><input name="q" aria-label="Search articles" placeholder="Search articles" defaultValue={query} />
      <select name="category" aria-label="Category" defaultValue={category}><option value="">All categories</option>
        {[...new Set(all.map(a => a.category))].map(c => <option key={c}>{c}</option>)}</select><button>Search</button></form>
    <div className="portfolio-list">{results.map(a => <Link className="portfolio-card" key={a.slug} href={"/articles/" + a.slug}>
      <span className="card-kicker">{a.category} · {readingMinutes(a.body)} min read</span><strong>{a.title}</strong><span>{markdownText(a.summary)}</span>
    </Link>)}</div>{!results.length && <p>No articles found.</p>}
  </PublicPage>;
}
export default function ArticlesPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<LoadingScreen />}><ArticleList {...props} /></Suspense>;
}