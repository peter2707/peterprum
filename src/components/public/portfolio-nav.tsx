import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const sections = [["Intro", "intro"], ["Work", "work"], ["Journey", "journey"], ["Skills", "skills"], ["Certifications", "certifications"], ["Contact", "contact"]];

export function PortfolioNav({ name, project = false }: { name: string; project?: boolean }) {
  return <header className="about-nav">
    <Link href={project ? "/about" : "/"} className="about-brand">{name}</Link>
    <nav aria-label="About sections">{sections.map(([label, id]) => project
      ? <Link key={id} href={"/about#" + id}>{label}</Link>
      : <a key={id} href={"#" + id}>{label}</a>)}</nav>
    <Link href="/" className="about-desktop-link">Desktop <ArrowUpRight size={15} /></Link>
  </header>;
}
