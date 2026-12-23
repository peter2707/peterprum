import { LoadingScreen } from "@/components/loading-screen";
import Image from "next/image";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { publicPageContent } from "@/lib/content/public-page";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { PublicPage, StructuredData } from "@/components/public/site";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const project = (await publicPageContent()).projects.find(p => p.slug === slug);
  if (!project) notFound();
  return pageMetadata(project.title + " | Peter Prum", project.description, "/projects/" + slug);
}
async function Project({ params }: Props) {
  const { slug } = await params;
  const content = await publicPageContent();
  const p = content.projects.find(item => item.slug === slug);
  if (!p) notFound();
  const origin = siteOrigin();
  return <PublicPage><AnalyticsTracker enabled={content.settings.analyticsEnabled} page="project" project={p.slug} />{origin && <StructuredData value={{ "@context": "https://schema.org", "@type": "CreativeWork",
    name: p.title, description: p.description, url: origin + "/projects/" + p.slug }} />}
    <article><h1>{p.title}</h1><p>{p.description}</p><p>{p.technologies.join(" · ")}</p>
      {([["Architecture", p.architecture], ["Challenge", p.challenge], ["Solution", p.solution]] as const).map(([label, value]) =>
        value && <section key={label}><h2>{label}</h2><p>{value}</p></section>)}
      {p.github && <p><a href={p.github}>GitHub repository</a></p>}{p.live && <p><a href={p.live}>Live demo</a></p>}
      {p.screenshot && <Image src={p.screenshot} alt={p.title + " screenshot"} className="project-screenshot" width={900} height={500} unoptimized />}
    </article></PublicPage>;
}
export default function ProjectPage(props: Props) {
  return <Suspense fallback={<LoadingScreen />}><Project {...props} /></Suspense>;
}