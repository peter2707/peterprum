import { connection } from "next/server";
import { z } from "zod";
import { githubFromUrl, githubUsername, publicRepoName } from "@/lib/integrations/github";
import { getDatabase } from "@/lib/database";

const repoSchema = z.array(z.object({ full_name: z.string(), description: z.string().nullable(),
  language: z.string().nullable(), stargazers_count: z.number(), updated_at: z.string(), private: z.boolean() }));
const eventSchema = z.array(z.object({ type: z.string(), repo: z.object({ name: z.string() }), created_at: z.string() }));
const calendarSchema = z.object({ data: z.object({ user: z.object({ contributionsCollection: z.object({
  contributionCalendar: z.object({ totalContributions: z.number(), weeks: z.array(z.object({
    contributionDays: z.array(z.object({ date: z.string(), contributionCount: z.number() })),
  })) }),
}) }) }) });
async function getCalendar(username: string, headers: Record<string, string>) {
  if (!process.env.GITHUB_TOKEN) return null;
  try {
    const response = await fetch("https://api.github.com/graphql", { method: "POST", headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ query: "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}",
        variables: { login: username } }), cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const calendar = calendarSchema.parse(await response.json()).data.user.contributionsCollection.contributionCalendar;
    return { total: calendar.totalContributions, weeks: calendar.weeks.slice(-13).map(week => week.contributionDays) };
  } catch { return null; }
}
export async function GET() {
  await connection();
  try {
    let username = githubUsername(process.env.GITHUB_USERNAME || "");
    if (!username) {
      const links = await getDatabase().socialLink.findMany({ where: { status: "PUBLISHED" }, select: { url: true } });
      username = links.map(link => githubFromUrl(link.url)).find(Boolean) || null;
    }
    if (!username) return Response.json({ state: "unconfigured" });
    const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "portfolio-desktop" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
    const base = "https://api.github.com/users/" + encodeURIComponent(username);
    const options = { headers, cache: "no-store" as const, signal: AbortSignal.timeout(8000) };
    const [reposResponse, eventsResponse] = await Promise.all([
      fetch(base + "/repos?type=owner&sort=updated&per_page=6", options),
      fetch(base + "/events/public?per_page=10", options),
    ]);
    if (!reposResponse.ok || !eventsResponse.ok) throw new Error("GitHub unavailable");
    const repos = repoSchema.parse(await reposResponse.json()).filter(repo => !repo.private && publicRepoName(repo.full_name))
      .map(repo => ({ name: repo.full_name, description: repo.description, language: repo.language,
        stars: repo.stargazers_count, updated: repo.updated_at }));
    const events = eventSchema.parse(await eventsResponse.json()).filter(event => publicRepoName(event.repo.name))
      .map(event => ({ type: event.type, repo: event.repo.name, date: event.created_at }));
    const calendar = await getCalendar(username, headers);
    return Response.json({ state: "ready", username, repos, events, calendar }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=300" } });
  } catch { return Response.json({ state: "unavailable" }, { headers: { "Cache-Control": "no-store" } }); }
}
