"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/lib/format";

export function SpendingByCategoryChart({
  data,
}: {
  data: { category: string; amount: number }[];
}) {
  const chartData = data.map((d) => ({ ...d, label: formatCategory(d.category) }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(240, chartData.length * 36)}>
      <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24 }}>
        <CartesianGrid horizontal={false} stroke="var(--grid-hairline)" />
        <XAxis
          type="number"
          tickFormatter={(v) => formatCurrency(v)}
          stroke="var(--axis-baseline)"
          tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={140}
          stroke="var(--axis-baseline)"
          tick={{ fill: "var(--ink-secondary)", fontSize: 12 }}
        />
        <Tooltip
          cursor={{ fill: "var(--grid-hairline)" }}
          formatter={(value) => formatCurrency(Number(value))}
          contentStyle={{
            background: "var(--chart-surface)",
            border: "1px solid var(--grid-hairline)",
            borderRadius: 8,
            color: "var(--ink-primary)",
            fontSize: 12,
          }}
        />
        <Bar dataKey="amount" fill="var(--series-1)" radius={[0, 4, 4, 0]} barSize={16} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function formatCategory(category: string) {
  return category
    .toLowerCase()
    .split("_")
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(" ");
}
