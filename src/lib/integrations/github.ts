import "server-only";

export function githubUsername(value: string): string | null {
  return /^(?!-)(?!.*--)[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(value) ? value : null;
}
export function githubFromUrl(value: string): string | null {
  try {
    const url = new URL(value);
    const parts = url.pathname.split("/").filter(Boolean);
    return url.protocol === "https:" && url.hostname === "github.com" && !url.port && !url.username && !url.password && parts.length === 1
      ? githubUsername(parts[0]) : null;
  } catch { return null; }
}
export function publicRepoName(value: string) {
  return /^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(value) && !value.endsWith("/..") && !value.endsWith("/.");
}
