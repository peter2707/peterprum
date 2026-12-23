"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLink, Music2 } from "lucide-react";
import { usePublicContent } from "../virtual/content-context";

type Music = { state: "playing" | "idle" | "unavailable"; playlistId?: string | null;
  track?: { title: string; artist: string; artwork: string | null; url: string } };
type GitHub = { state: "ready" | "unconfigured" | "unavailable"; username?: string;
  repos?: { name: string; description: string | null; language: string | null; stars: number; updated: string }[];
  calendar?: { total: number; weeks: { date: string; contributionCount: number }[][] } | null;
  events?: { type: string; repo: string; date: string }[] };

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  return <header className="portfolio-heading"><p className="eyebrow"><span className="eyebrow-line" /> Workspace</p>
    <h1>{title}</h1><p className="portfolio-description">{subtitle}</p></header>;
}
function MusicView() {
  const [music, setMusic] = useState<Music | null>(null);
  const [player, setPlayer] = useState(false);
  useEffect(() => {
    let alive = true;
    let controller: AbortController | undefined;
    async function refresh() {
      if (document.hidden) return;
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch("/api/music", { signal: controller.signal });
        const data = await response.json() as Music;
        if (alive && !controller.signal.aborted) setMusic(data);
      } catch { if (alive && !controller.signal.aborted) setMusic({ state: "unavailable" }); }
    }
    void refresh();
    const timer = window.setInterval(refresh, 45000);
    const visible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", visible);
    return () => { alive = false; controller?.abort(); clearInterval(timer); document.removeEventListener("visibilitychange", visible); };
  }, []);
  return <>
    <Heading title="Music" subtitle="A little soundtrack for this workspace." />
    <h2>Currently playing</h2>
    <div className="music-now">
      {music?.state === "playing" && music.track ? <>
        {music.track.artwork && <Image src={music.track.artwork} width={72} height={72} unoptimized alt="Album cover" />}
        <div><strong>{music.track.title}</strong><p>{music.track.artist}</p>
          <a href={music.track.url} target="_blank" rel="noreferrer">Open in Spotify <ExternalLink size={13} /></a></div>
        <span className="equalizer" aria-label="Music playing">{[0, 1, 2, 3].map(n => <i key={n} />)}</span>
      </> : <><Music2 size={24} /><span>{!music ? "Checking playback…" : music.state === "unavailable" ? "Playback unavailable" : "Not playing"}</span></>}
    </div>
    <h2>Favourite playlist</h2>
    {music?.playlistId ? <>
      <a className="portfolio-link" href={"https://open.spotify.com/playlist/" + music.playlistId} target="_blank" rel="noreferrer">Open playlist <ExternalLink size={14} /></a>
      <button className="portfolio-back" aria-expanded={player} onClick={() => setPlayer(!player)}>{player ? "Hide player" : "Show Spotify player"}</button>
      {player && <iframe className="spotify-player" title="Spotify playlist player" src={"https://open.spotify.com/embed/playlist/" + music.playlistId}
        loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />}
    </> : <p className="portfolio-empty">No playlist has been shared yet.</p>}
  </>;
}
function GitHubView() {
  const [data, setData] = useState<GitHub | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/github", { signal: controller.signal }).then(r => r.json()).then(setData)
      .catch(() => { if (!controller.signal.aborted) setData({ state: "unavailable" }); });
    return () => controller.abort();
  }, []);
  return <>
    <Heading title="GitHub activity" subtitle="Recent public activity and repositories." />
    {!data ? <p role="status">Loading GitHub activity…</p> : data.state !== "ready" ? <p className="portfolio-empty">
      {data.state === "unconfigured" ? "GitHub profile has not been configured." : "GitHub activity is temporarily unavailable."}</p> : <>
      <a className="portfolio-link" href={"https://github.com/" + data.username} target="_blank" rel="noreferrer">View profile <ExternalLink size={14} /></a>
      {data.calendar && <><h2>Contributions</h2><p>{data.calendar.total} contributions in the past year</p>
        <div className="contribution-grid" role="img" aria-label="GitHub contributions over the last 13 weeks">
          {data.calendar.weeks.map(week => <div key={week[0]?.date}>{week.map(day =>
            <span key={day.date} title={day.date + ": " + day.contributionCount + " contributions"}
              data-level={Math.min(4, day.contributionCount)} />)}</div>)}
        </div></>}
      <h2>Repositories</h2>
      <div className="portfolio-list">{data.repos?.map(repo => <article className="portfolio-card" key={repo.name}>
        <strong><a href={"https://github.com/" + repo.name} target="_blank" rel="noreferrer">{repo.name} <ExternalLink size={14} /></a></strong>
        {repo.description && <p>{repo.description}</p>}<span>{[repo.language, "★ " + repo.stars].filter(Boolean).join(" · ")}</span>
      </article>)}</div>
      {!data.repos?.length && <p>No public repositories found.</p>}
      <h2>Recent public events</h2>
      <div className="portfolio-list">{data.events?.map((event, index) => <article className="portfolio-card" key={index}>
        <strong>{event.type.replace(/Event$/, "")}</strong>
        <a href={"https://github.com/" + event.repo} target="_blank" rel="noreferrer">{event.repo}</a>
        <span>{new Date(event.date).toLocaleDateString()}</span>
      </article>)}</div>
      {!data.events?.length && <p>No recent public events found.</p>}
    </>}
  </>;
}
function StatsView() {
  const { content } = usePublicContent();
  const technologies = [...new Set([...content.projects.flatMap(p => p.technologies),
    ...content.experience.flatMap(e => e.technologies), ...content.skillCategories.flatMap(c => c.skills)])].sort();
  return <>
    <Heading title="Developer stats" subtitle="A snapshot of the published portfolio." />
    <div className="stats-grid">{[["Projects", content.projects.length], ["Technologies", technologies.length],
      ["Experience roles", content.experience.length], ["Certifications", content.certifications.length]].map(([label, count]) =>
      <div className="portfolio-card" key={label}><strong className="stat-number">{count}</strong><span>{label}</span></div>)}</div>
    <h2>Technologies</h2><div className="portfolio-tags">{technologies.map(tech => <span key={tech}>{tech}</span>)}</div>
    {!technologies.length && <p className="portfolio-empty">No technologies published yet.</p>}
  </>;
}
export function IntegrationView({ kind }: { kind: "music" | "github" | "stats" }) {
  return kind === "music" ? <MusicView /> : kind === "github" ? <GitHubView /> : <StatsView />;
}
