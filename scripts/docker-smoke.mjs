import { randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { spawnSync } from "node:child_process";

const project = "peter-port-smoke-" + randomUUID().slice(0, 8);
const port = await new Promise((resolve, reject) => {
  const server = createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    if (!address || typeof address === "string") { server.close(); reject(new Error("No port.")); return; }
    server.close(() => resolve(address.port));
  });
});
const env = {
  ...process.env,
  AUTH_SECRET: randomBytes(32).toString("hex"),
  POSTGRES_PASSWORD: randomBytes(24).toString("hex"),
  APP_PORT: String(port),
  SITE_URL: "",
  ADMIN_EMAIL: "smoke@example.invalid",
  ADMIN_PASSWORD: randomBytes(24).toString("hex"),
};
function compose(args) {
  const result = spawnSync("docker", ["compose", "-f", "compose.yml", "-p", project, ...args], { env, stdio: "inherit" });
  if (result.error || result.status !== 0) throw result.error || new Error("Docker Compose failed: " + args[0]);
}
try {
  compose(["up", "--build", "--detach", "--wait", "--wait-timeout", "300"]);
  const base = "http://127.0.0.1:" + port;
  const health = await fetch(base + "/api/health", { signal: AbortSignal.timeout(10000) });
  if (!health.ok || (await health.json()).status !== "ok") throw new Error("Health check failed.");
  const home = await fetch(base);
  const html = await home.text();
  if (!home.ok || !html.includes("Peter Prum") || !home.headers.has("content-security-policy")) throw new Error("Homepage check failed.");
  const script = html.match(/<script[^>]+src="([^"]+\.js(?:\?[^"]*)?)"/);
  if (!script || !(await fetch(new URL(script[1], base))).ok) throw new Error("Static asset check failed.");
  const admin = await fetch(base + "/admin", { redirect: "manual" });
  const adminBody = await admin.text();
  const redirected = [302, 303, 307, 308].includes(admin.status) ||
    (admin.status === 200 && /http-equiv="refresh"[^>]*\/admin\/login/i.test(adminBody));
  if (!redirected) throw new Error("Admin redirect check failed: " + admin.status + " " + (adminBody.match(/.{0,80}admin\/login.{0,80}/)?.[0] || "no redirect"));
  compose(["run", "--rm", "-e", "ADMIN_EMAIL", "-e", "ADMIN_PASSWORD", "migrate", "npm", "run", "admin:create"]);
  const cookies = new Map();
  async function request(path, options = {}) {
    const headers = new Headers(options.headers);
    if (cookies.size) headers.set("cookie", [...cookies].map(([k, v]) => k + "=" + v).join("; "));
    const response = await fetch(base + path, { ...options, headers, redirect: "manual" });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0];
      const separator = pair.indexOf("=");
      if (separator > 0) cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
    }
    return response;
  }
  const csrf = await (await request("/api/auth/csrf")).json();
  const login = await request("/api/auth/callback/credentials", {
    method: "POST", headers: { Origin: base, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken: csrf.csrfToken, email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD, callbackUrl: base }),
  });
  if (![200, 302, 303].includes(login.status)) throw new Error("Login failed.");
  const dashboard = await request("/admin");
  const dashboardHtml = await dashboard.text();
  if (!dashboard.ok || !dashboardHtml.includes("Workspace overview") || /http-equiv="refresh"[^>]*\/admin\/login/i.test(dashboardHtml)) {
    throw new Error("Authenticated dashboard check failed.");
  }
  const form = new FormData();
  form.set("file", new Blob(["%PDF-1.7\nSmoke test"], { type: "application/pdf" }), "test.pdf");
  form.set("kind", "RESUME");
  const upload = await request("/api/admin/media", { method: "POST", headers: { Origin: base }, body: form });
  if (!upload.ok) throw new Error("Media upload failed: " + upload.status);
  const { id } = await upload.json();
  const media = await request("/media/" + id);
  if (!media.ok || !(await media.text()).startsWith("%PDF-")) throw new Error("Media download failed.");
  console.log("Docker smoke checks passed.");
} finally {
  // This unique project contains only resources created by this smoke run.
  compose(["down", "--volumes", "--remove-orphans", "--rmi", "local"]);
}