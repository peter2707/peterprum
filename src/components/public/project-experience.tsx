import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Markdown } from "@/components/portfolio/markdown";
import { ArchitectureDiagram } from "@/components/portfolio/architecture-diagram";
import { projectArchitecture } from "@/content/project-architecture";
import { PortfolioNav } from "./portfolio-nav";
import type { PublicContent } from "@/content/public";

export function ProjectExperience({ project: p, name }: { project: PublicContent["projects"][number]; name: string }) {
  const images = p.images?.length ? p.images : p.screenshot ? [{ src: p.screenshot, alt: "Project preview for " + p.title }] : [];
  const [cover, ...gallery] = images;
  const architecture = Object.hasOwn(projectArchitecture, p.slug) ? projectArchitecture[p.slug] : undefined;
  return <main id="main-content" tabIndex={-1} className="about-experience project-experience">
    <PortfolioNav name={name} project />
    <article className="project-story">
      <Link href="/about#work" className="about-cta project-back"><ArrowLeft size={16} /> Back to portfolio projects</Link>
      <header className="project-story-heading">
        <p className="about-kicker"><span /> Project case study / {p.status}</p>
        <h1>{p.title}</h1>
        <div className="project-story-description"><Markdown body={p.description} /></div>
        <div className="about-tags">{p.technologies.map(tech => <span key={tech}>{tech}</span>)}</div>
        <div className="project-story-links">
          {p.github && <a className="about-cta" href={p.github} target="_blank" rel="noreferrer">GitHub repository <ArrowUpRight size={16} /></a>}
          {p.live && <a className="about-cta" href={p.live} target="_blank" rel="noreferrer">Live demo <ArrowUpRight size={16} /></a>}
        </div>
      </header>
      {cover && <figure className="project-story-cover"><Image src={cover.src} alt={cover.alt} width={1200} height={800} unoptimized priority />
        <figcaption>{cover.alt}</figcaption></figure>}
      <div className="project-story-sections">
        {(p.architecture || architecture) && <section className="is-wide"><h2>Architecture</h2><div>
          {architecture && <ArchitectureDiagram architecture={architecture} title={p.title} id={"architecture-" + p.slug} />}
          {p.architecture && <Markdown body={p.architecture} />}
        </div></section>}
        {([["Challenge", p.challenge], ["Solution", p.solution]] as const).map(([label, value]) =>
          value && <section key={label}><h2>{label}</h2><div><Markdown body={value} /></div></section>)}
        {gallery.length > 0 && <section className="is-wide"><h2>Gallery</h2><div className="project-story-gallery">
          {gallery.map(image => <figure key={image.src}><Image src={image.src} alt={image.alt} width={1200} height={800} unoptimized />
            <figcaption>{image.alt}</figcaption></figure>)}
        </div></section>}
      </div>
      <Link href="/about#work" className="about-cta project-back"><ArrowLeft size={16} /> Back to portfolio projects</Link>
    </article>
  </main>;
}
