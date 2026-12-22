import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdministrator } from "@/lib/auth/authorize";
import { monitoringData } from "@/lib/monitoring";
import { AdminShell } from "@/components/admin/shell";

async function Monitoring({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const admin = await requireAdministrator();
  const params = await searchParams;
  const days = [1, 7, 30].includes(Number(params.days)) ? Number(params.days) : 7;
  const data = await monitoringData(days);
  const total = data.health.reduce((n, row) => n + row._count._all, 0);
  const healthy = data.health.filter(row => row.status === 200).reduce((n, row) => n + row._count._all, 0);
  return <AdminShell email={admin.email} section="monitoring">
    <div className="cms-heading"><h1>Monitoring</h1><form><label>Range <select name="days" defaultValue={days}>
      {[1, 7, 30].map(n => <option key={n} value={n}>Last {n} days</option>)}</select></label><button>Apply</button></form></div>
    <div className="cms-metrics">
      <section><span>Current process uptime</span><strong>{Math.floor(data.processUptimeSeconds / 60)} min</strong></section>
      <section><span>Successful stored probes</span><strong>{total ? Math.round(healthy / total * 100) + "%" : "No probes"}</strong></section>
      <section><span>Failed sign-ins</span><strong>{data.failures}</strong></section>
    </div>
    <section className="cms-panel"><h2>API responses</h2>
      {data.api.length ? <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Route</th><th>Status</th><th>Requests</th><th>Mean ms</th><th>Max ms</th></tr></thead>
        <tbody>{data.api.map(row => <tr key={row.route + row.status}><td>{row.route}</td><td>{row.status}</td><td>{row._count._all}</td>
          <td>{Math.round(row._avg.durationMs || 0)}</td><td>{row._max.durationMs}</td></tr>)}</tbody></table></div> : <p>No API measurements recorded.</p>}
    </section>
    <section className="cms-panel"><h2>Recent errors</h2>{data.errors.length ? <ul>{data.errors.map(row =>
      <li key={row.id}><span>{row.route} · {row.code}</span><small>{row.createdAt.toISOString()}</small></li>)}</ul> : <p>No errors recorded.</p>}</section>
    <section className="cms-panel"><h2>Administrator audit</h2>{data.audits.length ? <ul>{data.audits.map((row, i) =>
      <li key={i}><span>{row.action} · {row.resource}</span><small>{row.createdAt.toISOString()}</small></li>)}</ul> : <p>No audit entries.</p>}</section>
    <p>Health percentages reflect stored probes only. Database outages may prevent storage. Process uptime applies to this server instance.</p>
  </AdminShell>;
}
export default function MonitoringPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<main>Loading monitoring…</main>}><Monitoring {...props} /></Suspense>;
}