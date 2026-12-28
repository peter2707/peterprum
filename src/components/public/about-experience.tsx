import Link from "next/link";
import { PortfolioNav } from "./portfolio-nav";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { publicPageContent } from "@/lib/content/public-page";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { StructuredData } from "./site";
import { siteOrigin } from "@/lib/seo";
import { SocialLink } from "./social-link";
import { ProfileActions } from "./profile-actions";
import { githubProfile } from "@/lib/content/profile-links";
import { ContactForm } from "@/components/portfolio/contact-form";
import { Sculpture } from "./sculpture";
import { ScrollReveal } from "./scroll-reveal";
import Image from "next/image";
import { Markdown } from "@/components/portfolio/markdown";
import { markdownText } from "@/lib/content/markdown-text";
import { groupProjects } from "@/lib/content/project-groups";

export async function AboutExperience() {
  const content = await publicPageContent();
  const { profile, projects, experience, education, skillCategories, certifications } = content;
  const { featured, more } = groupProjects(projects);
  const origin = siteOrigin();
  return <main id="main-content" className="about-experience">
    <ScrollReveal />
    <AnalyticsTracker enabled={content.settings.analyticsEnabled} page="about" />
    {origin && <StructuredData value={{ "@context": "https://schema.org", "@type": "Person", name: profile.name, url: origin + "/about" }} />}
    <PortfolioNav name={content.settings.name} />
    <section id="intro" className="about-hero">
      <div className="about-hero-copy">
        <p className="about-kicker"><span /> Portfolio / About</p>
        <h1>{profile.name}<span>.</span></h1>
        {profile.introduction && <div className="about-lead"><Markdown body={profile.introduction} /></div>}
        {profile.background && <div className="about-description"><Markdown body={profile.background} /></div>}
        <div className="about-actions">
          <a href="#work" className="about-cta">Explore my work <ArrowDown size={17} /></a>
          <ProfileActions resume={profile.resume} github={githubProfile(profile)} className="about-cta" />
        </div>
      </div>
      <Sculpture />
    </section>
    <section id="work" className="about-section about-reveal">
      <p className="about-kicker"><span /> 01 / Selected work</p><h2>Projects</h2>
      {projects.length ? <div className="about-grid">{featured.map(p =>
        <Link key={p.slug} className="about-card" href={"/projects/" + p.slug}>
          {(p.images?.[0]?.src || p.screenshot) && <Image className="about-project-cover" src={p.images?.[0]?.src || p.screenshot} alt="" width={960} height={640} unoptimized />}
          <h3>{p.title} <ArrowUpRight size={19} /></h3><p>{markdownText(p.description)}</p>
          <div className="about-tags">{p.technologies.map(t => <span key={t}>{t}</span>)}</div>
        </Link>)}</div> : <p>No projects have been published yet.</p>}
      {more.length > 0 && <><h3 className="about-more-title">More projects</h3><ul className="about-more">{more.map(p =>
        <li key={p.slug}><Link href={"/projects/" + p.slug}><strong>{p.title}</strong>
          <span>{p.technologies.slice(0, 4).join(", ")}</span><ArrowUpRight size={16} aria-hidden="true" /></Link></li>)}</ul></>}
    </section>
    <section id="journey" className="about-section about-reveal">
      <p className="about-kicker"><span /> 02 / Professional journey</p><h2>Experience & education</h2>
      <div className="about-grid">
        <div className="about-card"><h3>Experience</h3>{experience.length ? experience.map(e =>
          <article className="about-record" key={e.title}><h4>{e.title}</h4><small>{e.organisation} · {e.period}</small>
            {e.responsibilities.map(r => <p key={r}>{r}</p>)}
            {e.technologies.length > 0 && <div className="about-tags">{e.technologies.map(t => <span key={t}>{t}</span>)}</div>}</article>) : <p>No experience entries have been published yet.</p>}</div>
        <div className="about-card"><h3>Education</h3>{education.length ? education.map(e =>
          <article className="about-record" key={e.title}><h4>{e.title}</h4><small>{e.institution} · {e.period}</small><p>{e.major}</p></article>)
          : <p>No education entries have been published yet.</p>}</div>
      </div>
    </section>
    <section id="skills" className="about-section about-reveal">
      <p className="about-kicker"><span /> 03 / Technical profile</p><h2>Skills</h2>
      {skillCategories.some(c => c.skills.length) ? <div className="about-grid">{skillCategories.filter(c => c.skills.length).map(c =>
        <article className="about-card" key={c.name}><h3>{c.name}</h3><div className="about-tags">{c.skills.map(s => <span key={s}>{s}</span>)}</div></article>)}</div>
        : <p>No skills have been published yet.</p>}
      {profile.interests.length > 0 && <div className="about-tags">{profile.interests.map(i => <span key={i}>{i}</span>)}</div>}
    </section>
    <section id="certifications" className="about-section about-reveal">
      <p className="about-kicker"><span /> 04 / Credentials</p><h2>Certifications</h2>
      {certifications.length ? <div className="about-grid">{certifications.map(c =>
        <article className="about-card" key={c.title}><h3>{c.title}</h3><p>{c.issuer}{c.date ? " · " + c.date : ""}</p>
          {c.url && <SocialLink href={c.url}>View credential</SocialLink>}</article>)}</div> : <p>No certifications have been published yet.</p>}
    </section>
    <section id="contact" className="about-section about-reveal">
      <p className="about-kicker"><span /> 05 / Get in touch</p><h2>Contact</h2>
      {profile.email && <a className="about-cta" href={"mailto:" + profile.email}>{profile.email} <ArrowUpRight size={16} /></a>}
      {profile.socials.map(s => <p key={s.url}><SocialLink href={s.url}>{s.label}</SocialLink></p>)}
      {content.settings.contactEnabled && <ContactForm />}
      <Link href="/" className="about-cta">Return to desktop <ArrowRight size={16} /></Link>
    </section>
  </main>;
}
