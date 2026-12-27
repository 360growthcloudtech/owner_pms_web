"use client"

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { series } from "@/lib/load"
import { num } from "@/lib/format"

type Point = ReturnType<typeof series>[number]
const compact = (n: number) => (n >= 1e5 ? `${+(n / 1e5).toFixed(1)}L` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n))
const VIEW = {
  requests: { name: "Requests", color: "var(--chart-1)", text: num, tick: compact },
  errors: { name: "Errors", color: "var(--chart-4)", text: num, tick: compact },
  ms: { name: "Response time", color: "var(--chart-5)", text: (n: number) => `${num(n)} ms`, tick: (n: number) => `${compact(n)} ms` },
}
export type Measure = keyof typeof VIEW

export function LoadChart({ data, measure = "requests", className = "h-60" }: { data: Point[]; measure?: Measure; className?: string }) {
  const v = VIEW[measure]
  return (
    <div className={className} role="img" aria-label={`${v.name} over time. Highest: ${v.text(Math.max(...data.map((d) => d[measure])))}`}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
          <YAxis tickLine={false} axisLine={false} width={measure === "ms" ? 58 : 40} allowDecimals={false} tickFormatter={v.tick} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
          <Tooltip
            cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined
              return active && p ? (
                <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{p.label}</p>
                  <p className="tabular-nums">{num(p.requests)} requests</p>
                  <p className="tabular-nums">{num(p.errors)} errors</p>
                  <p className="tabular-nums">{num(p.ms)} ms on average</p>
                </div>
              ) : null
            }}
          />
          <Area type="monotone" dataKey={measure} stroke={v.color} strokeWidth={2} fill={v.color} fillOpacity={0.12} isAnimationActive={false} activeDot={{ r: 4 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
