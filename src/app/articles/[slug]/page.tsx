import { LoadingScreen } from "@/components/loading-screen";
import { PublicPage, StructuredData } from "@/components/public/site";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { analyticsEnabled } from "@/lib/analytics/server";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { connection } from "next/server";
import { publishedArticles } from "@/lib/content/articles";
import { markdownText } from "@/lib/content/markdown-text";
import { Markdown, readingMinutes } from "@/components/portfolio/markdown";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  await connection();
  const { slug } = await params;
  const article = (await publishedArticles()).find(a => a.slug === slug);
  if (!article) notFound();
  return pageMetadata(article.title + " | Peter Prum", markdownText(article.summary), "/articles/" + slug);
}
async function Article({ params }: Props) {
  await connection();
  const { slug } = await params;
  const all = await publishedArticles();
  const article = all.find(a => a.slug === slug);
  if (!article) notFound();
  const related = all.filter(a => a.slug !== slug && (a.category === article.category || a.tags.some(t => article.tags.includes(t)))).slice(0, 4);
  return <PublicPage>{siteOrigin() && <StructuredData value={{ "@context": "https://schema.org", "@type": "Article", headline: article.title, description: markdownText(article.summary), url: siteOrigin() + "/articles/" + slug }} />}<AnalyticsTracker enabled={await analyticsEnabled()} page="article" article={article.slug} /><Link href="/articles">← All articles</Link><article>
    <p className="card-kicker">{article.category} · {readingMinutes(article.body)} min read</p>
    <h1>{article.title}</h1><Markdown body={article.summary} />
    <div className="portfolio-tags">{article.tags.map(t => <span key={t}>{t}</span>)}</div>
    <Markdown body={article.body} />
  </article>{related.length > 0 && <section><h2>Related articles</h2>{related.map(a =>
    <p key={a.slug}><Link href={"/articles/" + a.slug}>{a.title}</Link></p>)}</section>}</PublicPage>;
}
export default function ArticlePage(props: Props) {
  return <Suspense fallback={<LoadingScreen />}><Article {...props} /></Suspense>;
}