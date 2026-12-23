"use client";

import Link from "next/link";
import { AdminThemeToggle } from "./theme-toggle";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { LayoutDashboard, LogOut, ExternalLink, Images, Inbox, Activity, Users, Plug } from "lucide-react";
import { resourceKeys, resourceConfig, type ResourceKey } from "@/lib/cms/resources";
import { logout } from "@/app/admin/actions";

function SectionLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);
  return <Link href={href} prefetch={false} onMouseEnter={prefetch} onFocus={prefetch} onTouchStart={prefetch}
    aria-current={current ? "page" : undefined}>{children}</Link>;
}

export function AdminShell({ email, role, children }: { email: string; role: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname.startsWith("/admin/content/") ? pathname.slice("/admin/content/".length) as ResourceKey : undefined;
  const section = ["/admin/media", "/admin/inbox", "/admin/monitoring", "/admin/accounts", "/admin/integrations"].find(path => path === pathname)?.split("/").at(-1);
  return <main id="main-content" tabIndex={-1} className="cms-shell">
    <aside className="cms-sidebar">
      <Link href="/admin" className="cms-brand"><Image src="/brand-mark.svg" alt="" width={28} height={28} unoptimized /> peterprum <span>Admin</span></Link>
      <nav aria-label="Administration">
        <SectionLink href="/admin" current={!active && !section}><LayoutDashboard size={16} /> Overview</SectionLink>
        <SectionLink href="/admin/media" current={section === "media"}><Images size={16} /> Media library</SectionLink>
        <SectionLink href="/admin/inbox" current={section === "inbox"}><Inbox size={16} /> Contact inbox</SectionLink>
        <SectionLink href="/admin/monitoring" current={section === "monitoring"}><Activity size={16} /> Monitoring</SectionLink>
        {role === "OWNER" && <SectionLink href="/admin/integrations" current={section === "integrations"}><Plug size={16} /> Integrations</SectionLink>}
        {role === "OWNER" && <SectionLink href="/admin/accounts" current={section === "accounts"}><Users size={16} /> Admin accounts</SectionLink>}
        <p>Content</p>
        {resourceKeys.map((key) => <SectionLink key={key} href={"/admin/content/" + key} current={active === key}>{resourceConfig(key).label}</SectionLink>)}
      </nav>
      <Link href="/" className="cms-exit"><ExternalLink size={15} /> View desktop</Link>
    </aside>
    <div className="cms-main">
      <header className="cms-top"><span>Administration</span><div><span>{email}</span>
        <AdminThemeToggle />
        <form action={logout}><button aria-label="Sign out" title="Sign out"><LogOut size={17} /></button></form></div></header>
      <div className="cms-content">{children}</div>
    </div>
  </main>;
}