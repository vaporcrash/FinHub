"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency, formatMonth } from "@/lib/format";

export function MonthlyTrendChart({ data }: { data: { month: string; amount: number }[] }) {
  const chartData = data.map((d) => ({ ...d, label: formatMonth(d.month) }));

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={chartData} margin={{ left: 8, right: 24, top: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--grid-hairline)" />
        <XAxis
          dataKey="label"
          stroke="var(--axis-baseline)"
          tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
        />
        <YAxis
          tickFormatter={(v) => formatCurrency(v)}
          stroke="var(--axis-baseline)"
          tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
          width={80}
        />
        <Tooltip
          formatter={(value) => formatCurrency(Number(value))}
          contentStyle={{
            background: "var(--chart-surface)",
            border: "1px solid var(--grid-hairline)",
            borderRadius: 8,
            color: "var(--ink-primary)",
            fontSize: 12,
          }}
        />
        <Line
          type="monotone"
          dataKey="amount"
          stroke="var(--series-1)"
          strokeWidth={2}
          dot={{ r: 4, fill: "var(--series-1)" }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
