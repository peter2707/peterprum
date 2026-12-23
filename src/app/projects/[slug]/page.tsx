import { ProjectExperience } from "@/components/public/project-experience";
import { markdownText } from "@/lib/content/markdown-text";
import { LoadingScreen } from "@/components/loading-screen";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { publicPageContent } from "@/lib/content/public-page";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { StructuredData } from "@/components/public/site";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const project = (await publicPageContent()).projects.find(p => p.slug === slug);
  if (!project) notFound();
  return pageMetadata(project.title + " | Peter Prum", markdownText(project.description), "/projects/" + slug);
}
async function Project({ params }: Props) {
  const { slug } = await params;
  const content = await publicPageContent();
  const p = content.projects.find(item => item.slug === slug);
  if (!p) notFound();
  const origin = siteOrigin();
  return <>{origin && <StructuredData value={{ "@context": "https://schema.org", "@type": "CreativeWork",
    name: p.title, description: markdownText(p.description), url: origin + "/projects/" + p.slug }} />}
    <AnalyticsTracker enabled={content.settings.analyticsEnabled} page="project" project={p.slug} />
    <ProjectExperience project={p} name={content.settings.name} />
  </>;
}
export default function ProjectPage(props: Props) {
  return <Suspense fallback={<LoadingScreen />}><Project {...props} /></Suspense>;
}