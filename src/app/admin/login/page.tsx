import Link from "next/link";
import { AdminThemeToggle } from "@/components/admin/theme-toggle";
import Image from "next/image";
import { LoginForm } from "./login-form";

export default function AdminLogin() {
  return <main id="main-content" tabIndex={-1} className="admin-screen">
    <section className="admin-card">
      <div className="admin-login-theme"><AdminThemeToggle /></div>
      <p className="eyebrow"><Image src="/brand-mark.svg" alt="" width={28} height={28} unoptimized /> peterprum administration</p>
      <h1>Administrator sign in</h1>
      <p>Access the protected portfolio workspace.</p>
      <LoginForm />
      <Link href="/" className="portfolio-back">Return to desktop</Link>
    </section>
  </main>;
}