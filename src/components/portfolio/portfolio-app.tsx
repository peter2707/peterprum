"use client";

import { useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen, Code2, Download, ExternalLink, FileText, Search, Terminal } from "lucide-react";
import { usePublicContent } from "../virtual/content-context";
import type { DesktopApp } from "../desktop/apps";
import { VirtualTerminal } from "../virtual/terminal";
import { VirtualFiles } from "../virtual/file-manager";

type AppId = DesktopApp["id"];

function AppHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return <header className="portfolio-heading">
    <p className="eyebrow"><span className="eyebrow-line" /> {eyebrow}</p>
    <h1>{title}</h1>
    {description && <p>{description}</p>}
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
    {content.profile.image ? <Image src={content.profile.image} alt={content.profile.name} width={72} height={72} unoptimized className="profile-picture" /> : <div className="profile-monogram" aria-hidden="true">{content.profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div>}
    <AppHeading eyebrow="Personal profile" title={content.profile.name} description={content.profile.introduction} />
    {content.profile.background && <p>{content.profile.background}</p>}
    <h2>Career interests</h2>
    {content.profile.interests.length ? <Tags values={content.profile.interests} /> : <EmptyState>Career interests have not been added yet.</EmptyState>}
    <h2>Social links</h2>
    {content.profile.socials.length ? content.profile.socials.map((link) =>
      <a className="portfolio-link" key={link.label} href={link.url} target="_blank" rel="noreferrer">{link.label} <ExternalLink size={14} /></a>)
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
  if (project) return <>
    <button className="portfolio-back" onClick={() => setSelected(null)}><ArrowLeft size={15} /> All projects</button>
    <AppHeading eyebrow={project.status} title={project.title} description={project.description} />
    <Tags values={project.technologies} />
    <h2>Architecture</h2><p>{project.architecture}</p>
    <div className="architecture-flow"><span><Code2 size={16} /> Interface</span><ArrowRight size={16} /><span>Shared layer</span></div>
    <h2>Challenge</h2><p>{project.challenge}</p>
    <h2>Solution</h2><p>{project.solution}</p>
    {project.github && <a className="portfolio-link" href={project.github} target="_blank" rel="noreferrer">GitHub <ExternalLink size={14} /></a>}
    {project.live && <a className="portfolio-link" href={project.live} target="_blank" rel="noreferrer">Live demo <ExternalLink size={14} /></a>}
    {project.screenshot && <Image src={project.screenshot} alt={`${project.title} screenshot`} width={900} height={500} unoptimized className="project-screenshot" />}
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
    <div className="portfolio-list">{results.map((entry) =>
      <button className="portfolio-card" key={entry.slug} onClick={() => setSelected(entry.slug)}>
        <span className="card-kicker">{entry.status}{entry.featured ? " · Featured" : ""}</span>
        <strong>{entry.title} <ArrowRight size={16} /></strong>
        <span>{entry.description}</span><Tags values={entry.technologies} />
      </button>)}</div>
    {!results.length && <EmptyState>No projects match your filters.</EmptyState>}
  </>;
}
function HighlightedCode({ code }: { code: string }) {
  const tokens = code.split(/("[^"]*"|\b(?:type|const|export|return|function|interface)\b)/g);
  return <pre className="portfolio-code"><code>{tokens.map((token, index) =>
    <span key={index} className={token.startsWith('"') ? "code-string" : /^(type|const|export|return|function|interface)$/.test(token) ? "code-keyword" : undefined}>{token}</span>)}</code></pre>;
}
function ArticlesView() {
  const { content } = usePublicContent();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [selected, setSelected] = useState<string | null>(null);
  const published = content.articles.filter((article) => article.state === "published");
  const article = published.find((entry) => entry.slug === selected);
  const readingTime = (paragraphs: string[]) => Math.max(1, Math.ceil(paragraphs.join(" ").split(/\s+/).length / 200));
  if (article) return <>
    <button className="portfolio-back" onClick={() => setSelected(null)}><ArrowLeft size={15} /> All articles</button>
    <AppHeading eyebrow={`${article.category} · ${readingTime(article.paragraphs)} min read`} title={article.title} />
    <Tags values={article.tags} />
    {article.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
    {article.code && <HighlightedCode code={article.code} />}
    <h2>Related articles</h2>
    {published.filter((entry) => entry.slug !== article.slug).map((entry) =>
      <button className="portfolio-back" key={entry.slug} onClick={() => setSelected(entry.slug)}>{entry.title} <ArrowRight size={15} /></button>)}
  </>;
  const results = published.filter((entry) => (category === "All categories" || entry.category === category)
    && [entry.title, entry.category, ...entry.tags].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  return <>
    <AppHeading eyebrow="Technical writing" title="Articles" description="Explore technical articles and writing." />
    <SearchField value={query} onChange={setQuery} placeholder="Search articles" />
    <div className="portfolio-filters"><select aria-label="Article category" value={category} onChange={(event) => setCategory(event.target.value)}>
      <option>All categories</option>{[...new Set(published.map((entry) => entry.category))].map((item) => <option key={item}>{item}</option>)}
    </select></div>
    <div className="portfolio-list">{results.map((entry) => <button key={entry.slug} className="portfolio-card" onClick={() => setSelected(entry.slug)}>
      <span className="card-kicker"><BookOpen size={13} /> {entry.category} · {readingTime(entry.paragraphs)} min read</span>
      <strong>{entry.title} <ArrowRight size={16} /></strong><Tags values={entry.tags} />
    </button>)}</div>
    {!results.length && <EmptyState>No articles match your search.</EmptyState>}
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
      <span className="card-kicker">{event.period} · {event.category}</span><h2>{event.title}</h2><p>{event.description}</p>
    </article>)}
  </>;
}

function ContactForm() {
  const { content } = usePublicContent();
  const [prepared, setPrepared] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`Portfolio message from ${String(form.get("name")).trim()}`);
    const body = encodeURIComponent(`Reply to: ${String(form.get("email")).trim()}\n\n${String(form.get("message")).trim()}`);
    window.location.href = `mailto:${content.profile.email}?subject=${subject}&body=${body}`;
    setPrepared(true);
  }
  return <form className="contact-form" onSubmit={submit}>
    <label>Name<input name="name" required maxLength={100} /></label>
    <label>Email<input name="email" type="email" required maxLength={254} /></label>
    <label>Message<textarea name="message" required maxLength={3000} rows={5} /></label>
    <button className="return-button" type="submit">Open email client</button>
    {prepared && <p role="status">Your email client was requested. Send the message there to complete delivery.</p>}
  </form>;
}
export function PortfolioApp({ id }: { id: AppId }) {
  const { content } = usePublicContent();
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
      : <EmptyState>Contact details and the submission form will be available when configured.</EmptyState>}
    {content.profile.email && <ContactForm />}
    {content.profile.socials.map((link) => <a key={link.label} className="portfolio-link" href={link.url} target="_blank" rel="noreferrer">{link.label} <ExternalLink size={14} /></a>)}
  </div>;
  if (id === "resume") return <div className="portfolio-view">
    <AppHeading eyebrow="Document preview" title="Resume" />
    <div className="resume-preview"><FileText size={20} /><h2>{content.profile.name}</h2><p>Resume document</p></div>
    {content.profile.resume ? <a className="portfolio-link" href={content.profile.resume} download><Download size={16} /> Download resume PDF</a> : <EmptyState>No resume has been published yet.</EmptyState>}
  </div>;
  if (id === "system") return <div className="portfolio-view">
    <AppHeading eyebrow="About this desktop" title="System information" description="peter-port is a Linux-inspired portfolio workspace." />
    <div className="portfolio-card"><strong><Terminal size={16} /> Workspace</strong><p>Version 0.1 · Virtual desktop</p>
      <Tags values={["Next.js", "React", "TypeScript", "Zustand", "Tailwind CSS"]} /></div>
  </div>;
  return null;
}
