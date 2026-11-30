"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { MoodFace } from "@/components/MoodFace";

type Point = { date: string; label: string; mood: number | null };

const MOOD_LABEL = ["", "Sangat buruk", "Buruk", "Biasa", "Baik", "Sangat baik"];

/** Karakter mood sebagai titik/tick: SVG di dalam foreignObject agar sama persis dengan pemilih mood. */
function Face({ x, y, size, value }: { x: number; y: number; size: number; value: number }) {
  return (
    <foreignObject x={x - size / 2} y={y - size / 2} width={size} height={size} style={{ overflow: "visible" }}>
      <MoodFace value={value} className="h-full w-full" />
    </foreignObject>
  );
}

/** Grafik tren mood (dipisah agar Recharts dimuat belakangan lewat next/dynamic). */
export default function MoodTrendChart({ series, range }: { series: Point[]; range: 7 | 30 }) {
  const dot = range === 7 ? 26 : 14;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={series} margin={{ top: 16, right: 32, bottom: 0, left: -8 }}>
        <defs>
          {/* Gradien vertikal dari warna mood 5 (atas) ke mood 1 (bawah) */}
          <linearGradient id="moodArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--mood-5))" stopOpacity={0.45} />
            <stop offset="50%" stopColor="rgb(var(--mood-3))" stopOpacity={0.2} />
            <stop offset="100%" stopColor="rgb(var(--mood-2))" stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgb(var(--brand-100))" strokeDasharray="4 6" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "rgb(var(--muted))" }} tickLine={false} axisLine={false}
          interval={range === 7 ? 0 : "preserveStartEnd"} dy={8} />
        <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tickLine={false} axisLine={false} width={40}
          tick={({ x, y, payload }: { x: number; y: number; payload: { value: number } }) => (
            <Face x={x - 10} y={y} size={18} value={payload.value} />
          )} />
        <Tooltip
          cursor={{ stroke: "rgb(var(--ink))", strokeOpacity: 0.15, strokeWidth: 2 }}
          content={({ active, payload, label }) => {
            const v = payload?.[0]?.value as number | undefined;
            if (!active || v == null) return null;
            return (
              <div className="flex items-center gap-3 rounded-2xl bg-surface-raised px-3 py-2 shadow-lg ring-1 ring-brand-100">
                <MoodFace value={v} className="h-8 w-8" />
                <div>
                  <p className="text-xs text-muted">{label}</p>
                  <p className="text-sm font-bold text-ink">{MOOD_LABEL[Math.round(v)]} · {v}/5</p>
                </div>
              </div>
            );
          }}
        />
        <Area type="monotone" dataKey="mood" stroke="rgb(var(--ink))" strokeWidth={3} strokeLinecap="round"
          fill="url(#moodArea)" connectNulls isAnimationActive={false}
          dot={(p: { cx?: number; cy?: number; payload?: Point }) =>
            p.payload?.mood == null || p.cx == null || p.cy == null ? <g key={p.payload?.date} /> : (
              <Face key={p.payload.date} x={p.cx} y={p.cy} size={dot} value={p.payload.mood} />
            )}
          activeDot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
