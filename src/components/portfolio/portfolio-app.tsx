"use client";

import { SystemMonitor } from "../desktop/system-monitor";
import { IntegrationView } from "./integration-view";
import { track } from "@/lib/analytics/client";


import { useMemo, useState } from "react";
import { Markdown, readingMinutes } from "./markdown";
import { ProfileActions } from "@/components/public/profile-actions";
import { groupProjects } from "@/lib/content/project-groups";
import { githubProfile } from "@/lib/content/profile-links";
import { ArchitectureDiagram } from "./architecture-diagram";
import { projectArchitecture } from "@/content/project-architecture";
import { markdownText } from "@/lib/content/markdown-text";
import { ContactForm } from "./contact-form";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen, Download, ExternalLink, FileText, Search } from "lucide-react";
import { usePublicContent } from "../virtual/content-context";
import type { DesktopApp } from "../desktop/apps";
import dynamic from "next/dynamic";

const VirtualTerminal = dynamic(() => import("../virtual/terminal").then(module => module.VirtualTerminal), { loading: () => <p role="status">Loading terminal…</p> });
const VirtualFiles = dynamic(() => import("../virtual/file-manager").then(module => module.VirtualFiles), { loading: () => <p role="status">Loading files…</p> });

type AppId = DesktopApp["id"];

function AppHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return <header className="portfolio-heading">
    <p className="eyebrow"><span className="eyebrow-line" /> {eyebrow}</p>
    <h1>{title}</h1>
    {description && <div className="portfolio-description"><Markdown body={description} /></div>}
  </header>;
}
function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="portfolio-empty">{children}</div>;
}
function Tags({ values }: { values: string[] }) {
  return <div className="portfolio-tags">{values.map((value) => <span key={value}>{value}</span>)}</div>;
}
function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="portfolio-search"><Search size={17} /><input aria-label={placeholder}
    placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
function AboutView() {
  const { content } = usePublicContent();
  return <>
    {content.profile.image ? <Image src={content.profile.image} alt={content.profile.name} width={72} height={72} unoptimized className="profile-picture" /> : null}
    <AppHeading eyebrow="Personal profile" title={content.profile.name} description={content.profile.introduction} />
    {content.profile.background && <Markdown body={content.profile.background} />}
    <h2>Career interests</h2>
    {content.profile.interests.length ? <Tags values={content.profile.interests} /> : <EmptyState>Career interests have not been added yet.</EmptyState>}
    <div className="portfolio-actions">
    <a className="portfolio-link" href="/about" target="_blank" rel="noreferrer">Open full portfolio <ExternalLink size={14} /></a>
    <ProfileActions resume={content.profile.resume} github={githubProfile(content.profile)} className="portfolio-link" />
    </div>
    <h2>Social links</h2>
    {content.profile.socials.length ? content.profile.socials.map((link) =>
      <a className="portfolio-link" key={link.label} href={link.url} onClick={() => track("SOCIAL_CLICK")} target="_blank" rel="noreferrer">{link.label} <ExternalLink size={14} /></a>)
      : <EmptyState>Social links have not been added yet.</EmptyState>}
  </>;
}
function ProjectsView() {
  const { content } = usePublicContent();
  const [query, setQuery] = useState("");
  const [featured, setFeatured] = useState(false);
  const [technology, setTechnology] = useState("All technologies");
  const [selected, setSelected] = useState<string | null>(null);
  const technologies = [...new Set(content.projects.flatMap((project) => project.technologies))].sort();
  const project = content.projects.find((entry) => entry.slug === selected);
  const results = content.projects.filter((entry) =>
    (!featured || entry.featured) && (technology === "All technologies" || entry.technologies.includes(technology))
    && [entry.title, entry.description, ...entry.technologies].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  const groups = groupProjects(results);
  const card = (entry: (typeof results)[number]) =>
    <button className="portfolio-card" key={entry.slug} onClick={() => { track("PROJECT_VIEW", entry.slug); setSelected(entry.slug); }}>
      <span className="card-kicker">{entry.status}{entry.featured ? " · Featured" : ""}</span>
      <strong>{entry.title} <ArrowRight size={16} /></strong>
      <span>{markdownText(entry.description)}</span><Tags values={entry.technologies} />
    </button>;
  if (project) return <>
    <button className="portfolio-back" onClick={() => setSelected(null)}><ArrowLeft size={15} /> All projects</button>
    <AppHeading eyebrow={project.status} title={project.title} description={project.description} />
    <Tags values={project.technologies} />
    <h2>Architecture</h2>
    {Object.hasOwn(projectArchitecture, project.slug) && <ArchitectureDiagram architecture={projectArchitecture[project.slug]} title={project.title} id={"app-architecture-" + project.slug} />}
    <Markdown body={project.architecture} />
    <h2>Challenge</h2><Markdown body={project.challenge} />
    <h2>Solution</h2><Markdown body={project.solution} />
    {project.github && <a className="portfolio-link" href={project.github} target="_blank" rel="noreferrer">GitHub <ExternalLink size={14} /></a>}
    {project.live && <a className="portfolio-link" href={project.live} target="_blank" rel="noreferrer">Live demo <ExternalLink size={14} /></a>}
    {(project.images?.length ? project.images : project.screenshot ? [{ src: project.screenshot, alt: "Project preview for " + project.title }] : []).map(image =>
      <figure key={image.src}><Image src={image.src} alt={image.alt} width={960} height={640} unoptimized className="project-screenshot" />
        <figcaption>{image.alt}</figcaption></figure>)}
  </>;
  return <>
    <AppHeading eyebrow="Portfolio library" title="Projects" description="Explore project case studies and their technical design." />
    <SearchField value={query} onChange={setQuery} placeholder="Search projects" />
    <div className="portfolio-filters">
      <select aria-label="Filter by technology" value={technology} onChange={(event) => setTechnology(event.target.value)}>
        <option>All technologies</option>{technologies.map((tech) => <option key={tech}>{tech}</option>)}
      </select>
      <button aria-pressed={featured} onClick={() => setFeatured(!featured)}>Featured</button>
    </div>
    <div className="portfolio-list">{groups.featured.map(card)}</div>
    {groups.more.length > 0 && <><h2>More projects</h2><div className="portfolio-list">{groups.more.map(card)}</div></>}
    {!results.length && <EmptyState>No projects match your filters.</EmptyState>}
  </>;
}
function ArticlesView() {
  const { content } = usePublicContent();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [selected, setSelected] = useState<string | null>(null);
  const published = content.articles.filter(article => article.state === "published");
  const article = published.find(entry => entry.slug === selected);

  if (article) return <>
    <button className="portfolio-back" onClick={() => setSelected(null)}><ArrowLeft size={15} /> All articles</button>
    <AppHeading eyebrow={article.category + " · " + readingMinutes(article.body) + " min read"} title={article.title} />
    <Tags values={article.tags} /><Markdown body={article.body} />
    <a className="portfolio-link" href={"/articles/" + article.slug} target="_blank" rel="noreferrer">Open shareable article <ExternalLink size={14} /></a>
    <h2>Related articles</h2>
    {published.filter(entry => entry.slug !== article.slug && (entry.category === article.category || entry.tags.some(t => article.tags.includes(t)))).slice(0, 4).map(entry =>
      <button className="portfolio-back" key={entry.slug} onClick={() => { track("ARTICLE_VIEW", entry.slug); setSelected(entry.slug); }}>{entry.title} <ArrowRight size={15} /></button>)}
  </>;
  const results = published.filter(entry => (category === "All categories" || entry.category === category)
    && [entry.title, entry.category, ...entry.tags].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  return <>
    <AppHeading eyebrow="Technical writing" title="Articles" description="Explore technical articles and writing." />
    <SearchField value={query} onChange={setQuery} placeholder="Search articles" />
    <div className="portfolio-filters"><select aria-label="Article category" value={category} onChange={event => setCategory(event.target.value)}>
      <option>All categories</option>{[...new Set(published.map(entry => entry.category))].map(item => <option key={item}>{item}</option>)}
    </select></div>
    <div className="portfolio-list">{results.map(entry => <button key={entry.slug} className="portfolio-card" onClick={() => { track("ARTICLE_VIEW", entry.slug); setSelected(entry.slug); }}>
      <span className="card-kicker"><BookOpen size={13} /> {entry.category} · {readingMinutes(entry.body)} min read</span>
      <strong>{entry.title} <ArrowRight size={16} /></strong><Tags values={entry.tags} />
    </button>)}</div>
    {!results.length && <EmptyState>No articles match your search.</EmptyState>}
    <a className="portfolio-link" href="/articles" target="_blank" rel="noreferrer">Article index <ExternalLink size={14} /></a>
  </>;
}

function RecordsView({ kind }: { kind: "education" | "experience" | "certifications" }) {
  const { content } = usePublicContent();
  const titles = { education: "Education", experience: "Experience", certifications: "Certifications" };
  const records = content[kind];
  return <>
    <AppHeading eyebrow="Professional profile" title={titles[kind]} />
    {!records.length && <EmptyState>No {kind} entries have been added yet.</EmptyState>}
    {records.map((record) => <article className="portfolio-card" key={record.title}>
      <strong>{record.title}</strong>
      {"institution" in record && <><p>{record.institution} · {record.period}</p><p>{record.major}</p><Tags values={[...record.coursework, ...record.achievements]} /></>}
      {"organisation" in record && <><p>{record.organisation} · {record.period}</p>
        {record.responsibilities.map((text) => <p key={text}>{text}</p>)}<Tags values={[...record.technologies, ...record.achievements]} /></>}
      {"issuer" in record && <><p>{record.issuer} · {record.date}</p>
        {record.url && <a href={record.url} className="portfolio-link">Credential <ExternalLink size={14} /></a>}
        {record.image && <a href={record.image} className="portfolio-link">Certificate image <ExternalLink size={14} /></a>}</>}
    </article>)}
  </>;
}

function TimelineView() {
  const { content } = usePublicContent();
  const events = content.timeline;
  const [category, setCategory] = useState("All");
  const categories = [...new Set(events.map((event) => event.category))];
  const filtered = useMemo(() => events.filter((event) => category === "All" || event.category === category), [events, category]);
  return <>
    <AppHeading eyebrow="Portfolio history" title="Timeline" description="Project milestones and professional events." />
    <div className="portfolio-filters">{["All", ...categories].map((item) => <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div>
    {!filtered.length && <EmptyState>No timeline events have been added yet.</EmptyState>}
    {filtered.map((event) => <article className="timeline-entry" key={event.title}>
      <span className="card-kicker">{event.period} · {event.category}</span><h2>{event.title}</h2><Markdown body={event.description} />
    </article>)}
  </>;
}

export function PortfolioApp({ id }: { id: AppId }) {
  const { content } = usePublicContent();
  if (id === "earth") return <div className="portfolio-view">
    <AppHeading eyebrow="Live planet explorer" title="Earth Live" description="Explore detailed world terrain, live aircraft and satellite orbits." />
    <p>Start over Southeast Asia, then zoom out to explore the planet and its live orbital layers.</p>
    <a className="portfolio-link" href="/earth" target="_blank" rel="noreferrer">Launch Earth Live <ExternalLink size={14} /></a>
  </div>;
  if (id === "music" || id === "github" || id === "stats") return <div className="portfolio-view"><IntegrationView kind={id} /></div>;
  if (id === "terminal") return <VirtualTerminal />;
  if (id === "files") return <VirtualFiles />;
  if (id === "about") return <div className="portfolio-view"><AboutView /></div>;
  if (id === "projects") return <div className="portfolio-view"><ProjectsView /></div>;
  if (id === "articles") return <div className="portfolio-view"><ArticlesView /></div>;
  if (id === "education" || id === "experience" || id === "certifications") return <div className="portfolio-view"><RecordsView kind={id} /></div>;
  if (id === "timeline") return <div className="portfolio-view"><TimelineView /></div>;
  if (id === "skills") return <div className="portfolio-view">
    <AppHeading eyebrow="Technical profile" title="Skills" description="Technical skills and areas of expertise." />
    <div className="skill-grid">{content.skillCategories.map((category) => <article className="portfolio-card" key={category.name}>
      <strong>{category.name}</strong>{category.skills.length ? <Tags values={category.skills} /> : <span>Not yet added</span>}
    </article>)}</div>
  </div>;
  if (id === "contact") return <div className="portfolio-view">
    <AppHeading eyebrow="Get in touch" title="Contact" />
    {content.profile.email ? <a className="portfolio-link" href={`mailto:${content.profile.email}`}>{content.profile.email}</a>
      : null}
    {content.settings.contactEnabled && <ContactForm />}
    {content.profile.socials.map((link) => <a key={link.label} className="portfolio-link" href={link.url} onClick={() => track("SOCIAL_CLICK")} target="_blank" rel="noreferrer">{link.label} <ExternalLink size={14} /></a>)}
  </div>;
  if (id === "resume") return <div className="portfolio-view">
    <AppHeading eyebrow="Document preview" title="Resume" />
    <div className="resume-preview"><FileText size={20} /><h2>{content.profile.name}</h2><p>Resume document</p></div>
    {content.profile.resume ? <a className="portfolio-link" href={content.profile.resume} onClick={() => track("RESUME_DOWNLOAD")} download><Download size={16} /> Download resume PDF</a> : <EmptyState>No resume has been published yet.</EmptyState>}
  </div>;
  if (id === "system") return <SystemMonitor />;
  return null;
}
