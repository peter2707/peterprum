import { AnalyticsTracker } from "@/components/analytics-tracker";
import { SocialLink } from "./social-link";
import Link from "next/link";
import { publicPageContent } from "@/lib/content/public-page";
import { siteOrigin } from "@/lib/seo";
import { PublicPage, StructuredData } from "./site";
import { Markdown } from "@/components/portfolio/markdown";
import { markdownText } from "@/lib/content/markdown-text";
import { groupProjects } from "@/lib/content/project-groups";
import { ContactForm } from "@/components/portfolio/contact-form";

export type PublicSection = "about" | "projects" | "education" | "experience" | "contact";
export const sectionInfo = {
  about: ["About", "Personal profile and technical interests."],
  projects: ["Projects", "Explore portfolio projects and their technical design."],
  education: ["Education", "Education and coursework."],
  experience: ["Experience", "Professional experience and responsibilities."],
  contact: ["Contact", "Get in touch through the portfolio contact form."],
} as const;

export async function PublicSectionPage({ section }: { section: PublicSection }) {
  const content = await publicPageContent();
  const { featured, more } = groupProjects(content.projects);
  const projectCards = (projects: typeof content.projects) => <div className="portfolio-list">{projects.map(p =>
    <Link className="portfolio-card" key={p.slug} href={"/projects/" + p.slug}><strong>{p.title}</strong><span>{markdownText(p.description)}</span></Link>)}</div>;
  const origin = siteOrigin();
  return <PublicPage><AnalyticsTracker enabled={content.settings.analyticsEnabled} page={section} /><h1>{sectionInfo[section][0]}</h1>
    {section === "about" && <>
      {origin && <StructuredData value={{ "@context": "https://schema.org", "@type": "Person", name: content.profile.name, url: origin + "/about" }} />}
      <h2>{content.profile.name}</h2><Markdown body={content.profile.introduction} /><Markdown body={content.profile.background} />
      {content.profile.interests.length > 0 && <><h2>Career interests</h2><ul>{content.profile.interests.map(i => <li key={i}>{i}</li>)}</ul></>}
      {content.profile.socials.map(s => <p key={s.url}><SocialLink href={s.url}>{s.label}</SocialLink></p>)}
    </>}
    {section === "projects" && (content.projects.length ? <>{projectCards(featured)}
      {more.length > 0 && <><h2>More projects</h2>{projectCards(more)}</>}</> : <p>No projects published yet.</p>)}
    {section === "education" && (content.education.length ? content.education.map((e, i) =>
      <article className="portfolio-card" key={i}><h2>{e.title}</h2><p>{e.institution} · {e.period}</p><p>{e.major}</p>
        <ul>{[...e.coursework, ...e.achievements].map((v, j) => <li key={j}>{v}</li>)}</ul></article>) : <p>No education entries published yet.</p>)}
    {section === "experience" && (content.experience.length ? content.experience.map((e, i) =>
      <article className="portfolio-card" key={i}><h2>{e.title}</h2><p>{e.organisation} · {e.period}</p>
        <ul>{[...e.responsibilities, ...e.achievements].map((v, j) => <li key={j}>{v}</li>)}</ul>
        {e.technologies.length > 0 && <div className="portfolio-tags">{e.technologies.map(t => <span key={t}>{t}</span>)}</div>}</article>) : <p>No experience entries published yet.</p>)}
    {section === "contact" && (content.settings.contactEnabled ? <>
      {content.profile.email && <p><a href={"mailto:" + content.profile.email}>{content.profile.email}</a></p>}
      <ContactForm />{content.profile.socials.map(s => <p key={s.url}><a href={s.url}>{s.label}</a></p>)}
    </> : <p>Contact is currently unavailable.</p>)}
  </PublicPage>;
}