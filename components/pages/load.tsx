"use client"

import { useMemo, useRef, useState } from "react"
import { Activity, Blocks, CircleAlert, Gauge, LayoutGrid, Split, TrendingDown, TrendingUp, X } from "lucide-react"
import { Badge, ClinicLink, Figures, PageTitle, Pane, Segments, Table } from "@/components/kit"
import { LoadChart, type Measure } from "@/components/load-chart"
import { Button } from "@/components/ui/button"
import { type Clinic, type ModuleId, MODULES } from "@/lib/data"
import { num, percent } from "@/lib/format"
import { type Advice, ALL_MODULES, avgMs, errorRate, isBad, isMeasured, LIMITS, type Period, PERIODS, series, type Tie, usage, verdicts } from "@/lib/load"
import { isLive, isOn, usePlatform } from "@/lib/store"
import { cn } from "@/lib/utils"

const MEASURES: { value: Measure; label: string }[] = [
  { value: "requests", label: "Requests" },
  { value: "errors", label: "Errors" },
  { value: "ms", label: "Response time" },
]

/** Clinics down, modules across; a darker cell means more requests. */
function Heat({ clinics, period, picked, onPick }: { clinics: Clinic[]; period: Period; picked: { clinic?: string; module?: ModuleId }; onPick: (clinic: string, module: ModuleId) => void }) {
  const rows = clinics.map((c) => ({ c, cells: MODULES.map((m) => ({ m, u: usage([c], [m.id], period) })) }))
  const top = Math.max(1, ...rows.flatMap((r) => r.cells.map((x) => x.u.requests)))
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-xs">
        <thead className="text-muted-foreground">
          <tr>
            <th scope="col" className="sticky left-0 bg-card text-left font-medium">
              Clinic
            </th>
            {MODULES.map((m) => (
              <th key={m.id} scope="col" className="px-1 pb-1 font-medium">
                {m.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ c, cells }) => (
            <tr key={c.id}>
              <th scope="row" className="sticky left-0 z-10 max-w-40 truncate bg-card pr-2 text-left text-[13px] font-medium">
                {c.name}
              </th>
              {cells.map(({ m, u }) => {
                const strength = Math.sqrt(u.requests / top)
                const bad = isBad(u)
                const on = picked.clinic === c.id && picked.module === m.id
                return (
                  <td key={m.id} className="p-0">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => onPick(c.id, m.id)}
                      title={`${c.name}, ${m.name}: ${num(u.requests)} requests, ${percent(errorRate(u))} errors, ${num(avgMs(u))} ms`}
                      className={cn("flex h-9 w-full min-w-14 items-center justify-center gap-1 rounded-md tabular-nums outline-none hover:ring-2 hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-ring", strength > 0.55 ? "text-white" : "text-foreground", on && "ring-2 ring-foreground hover:ring-foreground", bad && !on && "ring-2 ring-rose-600")}
                      style={{ background: `color-mix(in oklch, var(--primary) ${Math.round(strength * 100)}%, var(--muted))` }}
                    >
                      {bad && <CircleAlert className={cn("size-3.5", strength > 0.55 ? "text-white" : "text-rose-700")} aria-label="Problem" />}
                      {isOn(c, m.id) ? num(u.requests) : "Off"}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const ADVICE: Record<Advice, { label: string; tone: "emerald" | "amber" | "rose"; when: string }> = {
  fine: { label: "Fine", tone: "emerald", when: "Keep it in the one backend." },
  watch: { label: "Watch", tone: "amber", when: `Takes ${LIMITS.watch}% or more of the server's time, grew ${LIMITS.growth}% or more in a month, or is slow. Look for slow queries.` },
  split: { label: "Think about splitting", tone: "rose", when: `Takes ${LIMITS.split}% or more, still grows by ${LIMITS.growth}% or more a month, and is not closely tied to other modules.` },
}
const TIE: Record<Tie, string> = { low: "Loosely", medium: "Partly", high: "Closely" }

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted-foreground">New</span>
  const n = Math.round(value)
  const Icon = n < 0 ? TrendingDown : TrendingUp
  return (
    <span className={cn("inline-flex items-center gap-1", n >= LIMITS.growth && "font-semibold text-amber-800")}>
      {n !== 0 && <Icon className="size-3.5" aria-hidden />}
      {n > 0 ? "+" : ""}
      {n}%
    </span>
  )
}

/** Growth and weight of each module, with advice about running it as its own service. */
function SplitAdvice({ clinics, picked, onPick }: { clinics: Clinic[]; picked?: ModuleId; onPick: (id: ModuleId) => void }) {
  const rows = useMemo(() => verdicts(clinics), [clinics])
  const split = rows.filter((r) => r.advice === "split").length
  const name = (id: ModuleId) => MODULES.find((m) => m.id === id)!.name
  return (
    <Pane icon={Split} title="Should a module become its own service?" note={`Last 30 full days, all clinics. ${split ? `${split === 1 ? "1 module is" : `${split} modules are`} worth thinking about.` : "No module needs it now."}`} bodyClassName="p-0">
      <Table head={[{ label: "Module" }, { label: "In a week", right: true }, { label: "In a month", right: true }, { label: "Server time" }, { label: "Response", right: true }, { label: "Tied to others" }, { label: "Advice" }]}>
        {rows.map((r) => (
          <tr key={r.id} className={cn(picked === r.id && "bg-primary/5")}>
            <td className="whitespace-nowrap">
              <button type="button" className="font-medium text-primary outline-none hover:underline focus-visible:underline" title="See it in the chart" onClick={() => onPick(r.id)}>
                {name(r.id)}
              </button>
            </td>
            <td className="text-right whitespace-nowrap tabular-nums">
              <Change value={r.week} />
            </td>
            <td className="text-right whitespace-nowrap tabular-nums">
              <Change value={r.month} />
            </td>
            <td>
              <span className="flex items-center gap-2 tabular-nums">
                <span className="h-2 w-24 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, r.share * 2)}%` }} />
                </span>
                {Math.round(r.share)}%
              </span>
            </td>
            <td className="text-right whitespace-nowrap tabular-nums">{num(r.ms)} ms</td>
            <td>{TIE[r.tie]}</td>
            <td>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Badge tone={ADVICE[r.advice].tone}>{ADVICE[r.advice].label}</Badge>
                <span className="min-w-40 flex-1 text-xs text-muted-foreground">{r.why}</span>
              </span>
            </td>
          </tr>
        ))}
      </Table>
      <dl className="grid gap-3 border-t bg-muted/30 px-4 py-3 text-xs sm:grid-cols-3">
        {(Object.keys(ADVICE) as Advice[]).map((a) => (
          <div key={a}>
            <dt>
              <Badge tone={ADVICE[a].tone}>{ADVICE[a].label}</Badge>
            </dt>
            <dd className="mt-1 text-muted-foreground">{ADVICE[a].when}</dd>
          </div>
        ))}
      </dl>
    </Pane>
  )
}

export function Load() {
  const all = usePlatform().clinics
  const clinics = useMemo(() => all.filter(isLive), [all])
  const details = useRef<HTMLDivElement>(null)
  const [period, setPeriod] = useState<Period>("today")
  const [measure, setMeasure] = useState<Measure>("requests")
  const [picked, setPicked] = useState<{ clinic?: string; module?: ModuleId }>({})
  const chosen = clinics.find((c) => c.id === picked.clinic)
  const chosenModule = MODULES.find((m) => m.id === picked.module)
  const some = chosen ? [chosen] : clinics
  const modules = picked.module ? [picked.module] : ALL_MODULES
  const total = usage(some, modules, period)
  const troubled = clinics.flatMap((c) => MODULES.map((m) => ({ c, m, u: usage([c], [m.id], period) }))).filter((x) => isBad(x.u))
  const byModule = MODULES.map((m) => ({ m, u: usage(some, [m.id], period) })).sort((a, b) => b.u.requests - a.u.requests)
  return (
    <>
      <PageTitle title="System load" note="Which clinic and module uses the server, and where it is slow">
        <Segments label="Period" value={period} onChange={setPeriod} options={PERIODS} />
      </PageTitle>
      {!isMeasured() && <p className="rounded-xl border bg-card px-4 py-3 text-[13px]">Nothing is measured yet, so every number here is zero. The backend does not count the requests of the clinics so far.</p>}
      {troubled.length > 0 && (
        <ul className="space-y-2">
          {troubled.map(({ c, m, u }) => (
            <li key={c.id + m.id} role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-[13px]">
              <CircleAlert className="size-4 text-rose-700" aria-hidden />
              <span className="min-w-0 flex-1 basis-60">
                <b className="font-semibold">
                  {m.name} is in trouble at {c.name}:
                </b>{" "}
                {percent(errorRate(u))} errors and {num(avgMs(u))} ms on average
              </span>
              <Button size="sm" variant="outline" onClick={() => setPicked({ clinic: c.id, module: m.id })}>
                Look at it
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Pane icon={LayoutGrid} title="Requests by clinic and module" note="Darker means more. Press a cell to see it below. A red border marks slow pages or many errors.">
        <Heat clinics={clinics} period={period} picked={picked} onPick={(clinic, id) => setPicked(picked.clinic === clinic && picked.module === id ? {} : { clinic, module: id })} />
      </Pane>
      <SplitAdvice
        clinics={clinics}
        picked={picked.clinic ? undefined : picked.module}
        onPick={(module) => {
          setPicked({ module })
          // Growth does not show in one day.
          if (period === "today") setPeriod("30d")
          details.current?.scrollIntoView({ behavior: "smooth", block: "start" })
        }}
      />
      <div ref={details} className="flex scroll-mt-20 flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">
          {chosenModule?.name ?? "All modules"}, {chosen?.name ?? "all clinics"}
        </span>
        {picked.module && (
          <Button size="sm" variant="ghost" onClick={() => setPicked({})}>
            <X /> Show all
          </Button>
        )}
      </div>
      <Figures
        items={[
          { label: "Requests", value: num(total.requests), icon: Activity },
          { label: "Errors", value: percent(errorRate(total)), note: `${num(total.errors)} requests failed`, icon: CircleAlert, tone: errorRate(total) >= 1 ? "rose" : "emerald" },
          { label: "Response time", value: `${num(avgMs(total))} ms`, note: "Average", icon: Gauge, tone: avgMs(total) >= 800 ? "rose" : "emerald" },
        ]}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Pane icon={Activity} title="Over time" actions={<Segments label="Measure" value={measure} onChange={setMeasure} options={MEASURES} />}>
          <LoadChart data={series(some, modules, period)} measure={measure} className="h-72" />
        </Pane>
        <Pane icon={Blocks} title="By module" note={chosen?.name ?? "All clinics"} bodyClassName="p-0">
          <Table head={[{ label: "Module" }, { label: "Requests", right: true }, { label: "Errors", right: true }, { label: "Time", right: true }]}>
            {byModule.map(({ m, u }) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td className="text-right tabular-nums">{num(u.requests)}</td>
                <td className={cn("text-right tabular-nums", errorRate(u) >= 1 && "font-semibold text-rose-700")}>{percent(errorRate(u))}</td>
                <td className={cn("text-right whitespace-nowrap tabular-nums", avgMs(u) >= 800 && "font-semibold text-rose-700")}>{num(avgMs(u))} ms</td>
              </tr>
            ))}
          </Table>
        </Pane>
      </div>
      {chosen && <ClinicLink clinic={chosen} note="Open this clinic" />}
    </>
  )
}
