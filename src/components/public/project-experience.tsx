import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Markdown } from "@/components/portfolio/markdown";
import { PortfolioNav } from "./portfolio-nav";
import type { PublicContent } from "@/content/public";

export function ProjectExperience({ project: p, name }: { project: PublicContent["projects"][number]; name: string }) {
  const images = p.images?.length ? p.images : p.screenshot ? [{ src: p.screenshot, alt: "Project preview for " + p.title }] : [];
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
      {images.length > 0 && <section className="project-story-gallery" aria-label="Project gallery">
        {images.map(image => <figure key={image.src}><Image src={image.src} alt={image.alt} width={1200} height={800} unoptimized />
          <figcaption>{image.alt}</figcaption></figure>)}
      </section>}
      <div className="project-story-sections">
        {([["Architecture", p.architecture], ["Challenge", p.challenge], ["Solution", p.solution]] as const).map(([label, value]) =>
          value && <section key={label}><h2>{label}</h2><Markdown body={value} /></section>)}
      </div>
      <Link href="/about#work" className="about-cta project-back"><ArrowLeft size={16} /> Back to portfolio projects</Link>
    </article>
  </main>;
}
