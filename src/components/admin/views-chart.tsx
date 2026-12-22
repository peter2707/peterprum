"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function ViewsChart({ data }: { data: { day: string; views: number }[] }) {
  return <div className="cms-chart">
    <ResponsiveContainer width="100%" height={220} minWidth={0}>
      <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#34445b" />
        <XAxis dataKey="day" tickFormatter={(day: string) => day.slice(5)} stroke="#aab9d2" fontSize={11} minTickGap={30} />
        <YAxis allowDecimals={false} stroke="#aab9d2" fontSize={11} width={32} />
        <Tooltip contentStyle={{ background: "#15243a", border: "1px solid #34445b", borderRadius: 8 }} />
        <Area type="monotone" dataKey="views" stroke="#8de4eb" fill="#285866" />
      </AreaChart>
    </ResponsiveContainer>
    <p className="sr-only">Daily page views. {data.map((item) => item.day + ": " + item.views).join(", ")}</p>
  </div>;
}
