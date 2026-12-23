import { AdminContentLoading } from "@/components/admin/content-loading";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdministrator } from "@/lib/auth/authorize";
import { dashboardData } from "@/lib/cms/dashboard";
import { ViewsChart } from "@/components/admin/views-chart";

async function AdminWorkspace({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  await requireAdministrator();
  const params = await searchParams;
  const days = [7, 30, 90].includes(Number(params.days)) ? Number(params.days) : 30;
  const data = await dashboardData(days);
  const metrics = [
    ["Page views", data.counts.PAGE_VIEW || 0], ["Estimated visitors", data.unique],
    ["Resume downloads", data.counts.RESUME_DOWNLOAD || 0], ["Contact submissions", data.counts.CONTACT_SUBMISSION || 0],
    ["Published projects", data.projects], ["Published articles", data.articles],
  ];
  return <>
    <div className="cms-heading"><div><p className="eyebrow">Workspace overview</p><h1>Dashboard</h1></div>
      <form><label>Range <select name="days" defaultValue={days}>
        {[7, 30, 90].map((n) => <option key={n} value={n}>Last {n} days</option>)}
      </select></label><button>Apply</button></form></div>
    <div className="cms-metrics">{metrics.map(([label, value]) => <section key={label}><span>{label}</span><strong>{value}</strong></section>)}</div>
    <section className="cms-panel"><h2>Audience insights</h2>
      <div className="cms-metrics">
        <section><span>Views vs previous period</span><strong>{data.previousViews
          ? (Math.round(((data.counts.PAGE_VIEW || 0) - data.previousViews) / data.previousViews * 100) > 0 ? "+" : "")
            + Math.round(((data.counts.PAGE_VIEW || 0) - data.previousViews) / data.previousViews * 100) + "%"
          : "No baseline"}</strong></section>
        <section><span>Contact submissions per 100 views</span><strong>{data.counts.PAGE_VIEW
          ? ((data.counts.CONTACT_SUBMISSION || 0) / data.counts.PAGE_VIEW * 100).toFixed(1) : "No views"}</strong></section>
      </div>
      <p>Comparisons use the previous period of equal length. Submission rates use recorded page views.</p>
    </section>
    <section className="cms-panel"><h2>Page views</h2><ViewsChart data={data.chart} /></section>
    <div className="cms-columns">
      {[["Popular projects", data.popularProjects], ["Popular articles", data.popularArticles]].map(([label, entries]) => <section className="cms-panel" key={String(label)}>
        <h2>{String(label)}</h2>{Array.isArray(entries) && entries.length ? <ul>{entries.map((entry: { subject: string; count: number }) => <li key={entry.subject}><span>{entry.subject}</span><strong>{entry.count}</strong></li>)}</ul> : <p>No views recorded in this range.</p>}
      </section>)}
    </div>
    <div className="cms-columns">
      <section className="cms-panel"><h2>Usage</h2>
        {data.usage.length ? <ul>{data.usage.map((item) => <li key={item.kind + ":" + item.subject}>
          <span>{item.kind.replaceAll("_", " ")} {item.subject || ""}</span><strong>{item.count}</strong></li>)}</ul> : <p>No analytics recorded in this range.</p>}
      </section>
      <section className="cms-panel"><h2>Recent audit activity</h2>
        {data.activity.length ? <ul>{data.activity.map((item, index) => <li key={index}>
          <span>{item.action} · {item.resource}</span><small>{item.createdAt.slice(0, 10)}</small></li>)}</ul> : <p>No audit activity in this range.</p>}
      </section>
    </div>
    <div className="cms-columns">
      <section className="cms-panel"><h2>Devices</h2>{data.devices.length ? <ul>{data.devices.map(row =>
        <li key={row.device}><span>{row.device}</span><strong>{row._count._all}</strong></li>)}</ul> : <p>No device data recorded.</p>}</section>
      <section className="cms-panel"><h2>Referring hosts</h2>{data.referrers.length ? <ul>{data.referrers.map(row =>
        <li key={row.referrerHost}><span>{row.referrerHost}</span><strong>{row._count.referrerHost}</strong></li>)}</ul> : <p>No external referrers recorded.</p>}</section>
    </div>
    <section className="cms-panel"><h2>System</h2><p>Database connection {data.healthy ? "healthy" : "unavailable"}.</p>
      <p>{data.messages} unread contact messages in this range.</p>
      <p>{data.failedLogins} failed sign-ins in this range.</p>
      <Link href="/admin/monitoring">Open monitoring</Link> · <Link href="/admin/content/profile">Edit profile</Link></section>
  </>;
}
export default function AdminPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<AdminContentLoading />}>
    <AdminWorkspace searchParams={props.searchParams} />
  </Suspense>;
}