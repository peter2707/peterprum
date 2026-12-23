"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function ViewsChart({ data }: { data: { day: string; views: number }[] }) {
  return <div className="cms-chart">
    <ResponsiveContainer width="100%" height={220} minWidth={0}>
      <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--cms-chart-grid)" />
        <XAxis dataKey="day" tickFormatter={(day: string) => day.slice(5)} stroke="var(--cms-chart-ink)" fontSize={11} minTickGap={30} />
        <YAxis allowDecimals={false} stroke="var(--cms-chart-ink)" fontSize={11} width={32} />
        <Tooltip contentStyle={{ background: "var(--cms-chart-surface)", border: "1px solid var(--cms-chart-grid)", borderRadius: 8 }} />
        <Area type="monotone" dataKey="views" stroke="var(--cms-chart-stroke)" fill="var(--cms-chart-fill)" />
      </AreaChart>
    </ResponsiveContainer>
    <p className="sr-only">Daily page views. {data.map((item) => item.day + ": " + item.views).join(", ")}</p>
  </div>;
}
