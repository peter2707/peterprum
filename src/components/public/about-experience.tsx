import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { publicPageContent } from "@/lib/content/public-page";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { StructuredData } from "./site";
import { siteOrigin } from "@/lib/seo";
import { SocialLink } from "./social-link";
import { ContactForm } from "@/components/portfolio/contact-form";
import { Sculpture } from "./sculpture";
import { ScrollReveal } from "./scroll-reveal";
import { resumeHighlights } from "@/content/resume-highlights";

export async function AboutExperience() {
  const content = await publicPageContent();
  const { profile, projects, experience, education, skillCategories } = content;
  const origin = siteOrigin();
  const sections = [["Intro", "intro"], ["Work", "work"], ["Journey", "journey"], ["Skills", "skills"], ["Contact", "contact"]];
  return <main id="main-content" className="about-experience">
    <ScrollReveal />
    <AnalyticsTracker enabled={content.settings.analyticsEnabled} page="about" />
    {origin && <StructuredData value={{ "@context": "https://schema.org", "@type": "Person", name: profile.name, url: origin + "/about" }} />}
    <header className="about-nav">
      <Link href="/" className="about-brand"><Image src="/brand-mark.svg" alt="" width={32} height={32} unoptimized /> {content.settings.name}</Link>
      <nav aria-label="About sections">{sections.map(([label, id]) => <a key={id} href={"#" + id}>{label}</a>)}</nav>
      <Link href="/" className="about-desktop-link">Desktop <ArrowUpRight size={15} /></Link>
    </header>
    <section id="intro" className="about-hero">
      <div className="about-hero-copy">
        <p className="about-kicker"><span /> Portfolio / About</p>
        <h1>{profile.name}<span>.</span></h1>
        {profile.introduction && <p className="about-lead">{profile.introduction}</p>}
        {profile.background && <p className="about-description">{profile.background}</p>}
        <a href="#work" className="about-cta">Explore my work <ArrowDown size={17} /></a>
      </div>
      <Sculpture />
    </section>
    <section id="work" className="about-section about-reveal">
      <p className="about-kicker"><span /> 01 / Selected work</p><h2>Projects</h2>
      {projects.length ? <div className="about-grid">{projects.map(p =>
        <Link key={p.slug} className="about-card" href={"/projects/" + p.slug}>
          <small>{p.status}</small><h3>{p.title} <ArrowUpRight size={19} /></h3><p>{p.description}</p>
          <div className="about-tags">{p.technologies.map(t => <span key={t}>{t}</span>)}</div>
        </Link>)}</div> : <div className="about-grid">{resumeHighlights.projects.map(p =>
        <article className="about-card" key={p.title}><small>Résumé highlight</small><h3>{p.title}</h3><p>{p.description}</p>
          <div className="about-tags">{p.technologies.map(t => <span key={t}>{t}</span>)}</div></article>)}</div>}
    </section>
    <section id="journey" className="about-section about-reveal">
      <p className="about-kicker"><span /> 02 / Professional journey</p><h2>Experience & education</h2>
      <div className="about-grid">
        <div className="about-card"><h3>Experience</h3>{experience.length ? experience.map(e =>
          <article className="about-record" key={e.title}><h4>{e.title}</h4><small>{e.organisation} · {e.period}</small>
            {e.responsibilities.map(r => <p key={r}>{r}</p>)}</article>) : resumeHighlights.experience.map(e => <article className="about-record" key={e.title}>
            <h4>{e.title}</h4><small>{e.organisation} · {e.period}</small><p>{e.description}</p></article>)}</div>
        <div className="about-card"><h3>Education</h3>{education.length ? education.map(e =>
          <article className="about-record" key={e.title}><h4>{e.title}</h4><small>{e.institution} · {e.period}</small><p>{e.major}</p></article>)
          : resumeHighlights.education.map(e => <article className="about-record" key={e.title}>
            <h4>{e.title}</h4><small>{e.institution} · {e.period}</small></article>)}</div>
      </div>
    </section>
    <section id="skills" className="about-section about-reveal">
      <p className="about-kicker"><span /> 03 / Technical profile</p><h2>Skills</h2>
      {skillCategories.some(c => c.skills.length) ? <div className="about-grid">{skillCategories.filter(c => c.skills.length).map(c =>
        <article className="about-card" key={c.name}><h3>{c.name}</h3><div className="about-tags">{c.skills.map(s => <span key={s}>{s}</span>)}</div></article>)}</div>
        : <div className="about-grid">{resumeHighlights.skills.map(c => <article className="about-card" key={c.name}>
          <h3>{c.name}</h3><div className="about-tags">{c.skills.map(s => <span key={s}>{s}</span>)}</div></article>)}</div>}
      {profile.interests.length > 0 && <div className="about-tags">{profile.interests.map(i => <span key={i}>{i}</span>)}</div>}
    </section>
    <section id="contact" className="about-section about-reveal">
      <p className="about-kicker"><span /> 04 / Get in touch</p><h2>Contact</h2>
      {profile.email && <a className="about-cta" href={"mailto:" + profile.email}>{profile.email} <ArrowUpRight size={16} /></a>}
      {profile.socials.map(s => <p key={s.url}><SocialLink href={s.url}>{s.label}</SocialLink></p>)}
      {content.settings.contactEnabled && <ContactForm />}
      <Link href="/" className="about-cta">Return to desktop <ArrowRight size={16} /></Link>
    </section>
  </main>;
}
