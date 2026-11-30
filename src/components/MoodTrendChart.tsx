"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { moodColor } from "@/lib/mood";

type Point = { date: string; label: string; mood: number | null };

/** Grafik tren mood (dipisah agar Recharts dimuat belakangan lewat next/dynamic). */
export default function MoodTrendChart({ series, range }: { series: Point[]; range: 7 | 30 }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={series} margin={{ top: 8, right: 24, bottom: 0, left: -24 }}>
        <CartesianGrid stroke="rgb(var(--brand-100))" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "rgb(var(--muted))" }} tickLine={false} axisLine={false}
          interval={range === 7 ? 0 : "preserveStartEnd"} />
        <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 12, fill: "rgb(var(--muted))" }} tickLine={false} axisLine={false} />
        <Tooltip
          formatter={(v) => [`${v} / 5`, "Mood"]}
          contentStyle={{
            backgroundColor: "rgb(var(--surface-raised))",
            borderRadius: 12,
            borderColor: "rgb(var(--brand-100))",
            color: "rgb(var(--ink))",
          }}
          labelStyle={{ color: "rgb(var(--muted))" }}
          itemStyle={{ color: "rgb(var(--ink))" }}
        />
        <Line type="monotone" dataKey="mood" stroke="rgb(var(--brand-700))" strokeWidth={2.5}
          dot={(p: { cx?: number; cy?: number; payload?: Point }) =>
            p.payload?.mood == null || p.cx == null || p.cy == null ? <g key={p.payload?.date} /> : (
              <circle key={p.payload.date} cx={p.cx} cy={p.cy} r={5} fill={moodColor(p.payload.mood).fill} stroke="rgb(var(--surface-raised))" strokeWidth={2} />
            )}
          activeDot={{ r: 6 }} connectNulls isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
