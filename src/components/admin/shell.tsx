"use client";

import Link from "next/link";
import { AdminThemeToggle } from "./theme-toggle";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { LayoutDashboard, LogOut, ExternalLink, Images, Inbox, Activity } from "lucide-react";
import { resourceKeys, resourceConfig, type ResourceKey } from "@/lib/cms/resources";
import { logout } from "@/app/admin/actions";

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname.startsWith("/admin/content/") ? pathname.slice("/admin/content/".length) as ResourceKey : undefined;
  const section = ["/admin/media", "/admin/inbox", "/admin/monitoring"].find(path => path === pathname)?.split("/").at(-1);
  return <main id="main-content" tabIndex={-1} className="cms-shell">
    <aside className="cms-sidebar">
      <Link href="/admin" className="cms-brand"><Image src="/brand-mark.svg" alt="" width={28} height={28} unoptimized /> peterprum <span>Admin</span></Link>
      <nav aria-label="Administration">
        <Link href="/admin" aria-current={!active && !section ? "page" : undefined}><LayoutDashboard size={16} /> Overview</Link>
        <Link href="/admin/media" aria-current={section === "media" ? "page" : undefined}><Images size={16} /> Media library</Link>
        <Link href="/admin/inbox" aria-current={section === "inbox" ? "page" : undefined}><Inbox size={16} /> Contact inbox</Link>
        <Link href="/admin/monitoring" aria-current={section === "monitoring" ? "page" : undefined}><Activity size={16} /> Monitoring</Link>
        <p>Content</p>
        {resourceKeys.map((key) => <Link key={key} href={"/admin/content/" + key} aria-current={active === key ? "page" : undefined}>{resourceConfig(key).label}</Link>)}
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