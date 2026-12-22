"use client";

import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  Cell,
  LabelList,
} from "recharts";

interface WinRatePoint {
  name: string;
  winRate: number;
  played: number;
}

interface WinRateChartProps {
  data: WinRatePoint[];
  height?: number;
}

function truncateLabel(value: string, max = 14) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export default function WinRateChart({ data, height }: WinRateChartProps) {
  if (!data || data.length === 0) return null;

  const computedHeight = height ?? Math.max(260, data.length * 36 + 32);

  return (
    <ResponsiveContainer
      width="100%"
      height={computedHeight}
      minWidth={0}
      minHeight={computedHeight}
      initialDimension={{ width: 520, height: computedHeight }}
    >
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 44, bottom: 4, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
        <XAxis
          type="number"
          domain={[0, 100]}
          tickFormatter={(v) => `${v}%`}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis
          dataKey="name"
          type="category"
          width={96}
          tickFormatter={(v) => truncateLabel(String(v))}
          tick={{ fill: "var(--foreground)", fontSize: 11, fontFamily: "var(--font-sans)" }}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--muted) 55%, transparent)" }}
          contentStyle={{
            background: "var(--popover)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            color: "var(--popover-foreground)",
            fontFamily: "var(--font-mono)",
            fontSize: "12px",
          }}
          formatter={(value, _name, item) => {
            const payload = item?.payload as WinRatePoint | undefined;
            const setsText = payload ? ` (${payload.played} sets)` : "";
            return [`${value}%${setsText}`, "Win Rate"];
          }}
        />
        <Bar dataKey="winRate" barSize={18} radius={[0, 3, 3, 0]}>
          {data.map((entry, index) => (
            <Cell
              key={entry.name}
              fill={index === 0 ? "var(--accent)" : "var(--foreground)"}
              fillOpacity={index === 0 ? 1 : 0.78}
            />
          ))}
          <LabelList
            dataKey="winRate"
            position="right"
            formatter={(v) => `${v}%`}
            style={{
              fill: "var(--muted-foreground)",
              fontSize: 11,
              fontFamily: "var(--font-mono)",
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
