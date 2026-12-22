import Link from "next/link";
import { LoginForm } from "./login-form";

export default function AdminLogin() {
  return <main className="admin-screen">
    <section className="admin-card">
      <p className="eyebrow"><span className="eyebrow-line" /> peter-port administration</p>
      <h1>Administrator sign in</h1>
      <p>Access the protected portfolio workspace.</p>
      <LoginForm />
      <Link href="/" className="portfolio-back">Return to desktop</Link>
    </section>
  </main>;
}
