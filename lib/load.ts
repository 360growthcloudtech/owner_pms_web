import { type Clinic, type ModuleId, MODULES } from "@/lib/data"
import { addDays, today } from "@/lib/format"

// Numbers of the table usage_hourly: requests, errors and response time per clinic, module and hour.
export type Period = "today" | "7d" | "30d"
export const PERIODS: { value: Period; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
]
export interface Usage {
  requests: number
  errors: number
  /** Requests times response time, to average later. */
  time: number
}
const HOURS = Array.from({ length: 24 }, (_, h) => h)

const NONE: Usage = { requests: 0, errors: 0, time: 0 }
/** One row of the table usage_hourly, by clinic, module, day and hour. Empty: the backend does not measure yet. */
const MEASURED = new Map<string, Usage>()
const hour = (c: Clinic, m: ModuleId, day: string, h: number) => MEASURED.get(`${c.id}|${m}|${day}|${h}`) ?? NONE
/** False until there is something to show. */
export const isMeasured = () => MEASURED.size > 0

const add = (a: Usage, b: Usage): Usage => ({ requests: a.requests + b.requests, errors: a.errors + b.errors, time: a.time + b.time })
const daysOf = (p: Period) => Array.from({ length: p === "today" ? 1 : p === "7d" ? 7 : 30 }, (_, i) => addDays(today(), -i)).reverse()
const dayUsage = (c: Clinic, m: ModuleId, day: string) => HOURS.reduce((sum, h) => add(sum, hour(c, m, day, h)), NONE)

export function usage(clinics: Clinic[], modules: readonly ModuleId[], period: Period) {
  let sum = NONE
  for (const c of clinics) for (const m of modules) for (const d of daysOf(period)) sum = add(sum, dayUsage(c, m, d))
  return sum
}
/** One point for each hour of today, or for each day. */
export function series(clinics: Clinic[], modules: readonly ModuleId[], period: Period) {
  const total = (read: (c: Clinic, m: ModuleId) => Usage) => clinics.reduce((s, c) => modules.reduce((t, m) => add(t, read(c, m)), s), NONE)
  const points = period === "today"
    ? HOURS.slice(0, new Date().getHours() + 1).map((h) => ({ label: `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`, ...total((c, m) => hour(c, m, today(), h)) }))
    : daysOf(period).map((d) => ({ label: `${Number(d.slice(8))} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(d.slice(5, 7)) - 1]}`, ...total((c, m) => dayUsage(c, m, d)) }))
  return points.map((p) => ({ ...p, ms: avgMs(p) }))
}
export const ALL_MODULES = MODULES.map((m) => m.id)
export const errorRate = (u: Usage) => (u.requests ? (u.errors / u.requests) * 100 : 0)
export const avgMs = (u: Usage) => (u.requests ? Math.round(u.time / u.requests) : 0)
export const isBad = (u: Usage) => u.requests > 0 && (errorRate(u) >= 1 || avgMs(u) >= 800)

/** How closely the code and data of a module are tied to the others. Set by us, not measured. */
export type Tie = "low" | "medium" | "high"
const TIES: Record<ModuleId, Tie> = { patients: "high", appointments: "high", clinical: "high", billing: "high", packages: "medium", pharmacy: "medium", app: "medium", messages: "low", loyalty: "medium", reports: "low" }

export type Advice = "fine" | "watch" | "split"
export interface Verdict {
  id: ModuleId
  /** Change in requests, in percent, against the days before. null: nothing to compare with. */
  week: number | null
  month: number | null
  /** Part of all the time the server worked in 30 days, in percent. */
  share: number
  ms: number
  tie: Tie
  advice: Advice
  why: string
}
/** The limits behind the advice, in percent. Change them here. */
export const LIMITS = { split: 25, watch: 20, growth: 20, small: 5 }

// Works with whole percents, as the page shows them.
export function judge({ share: exact, month, tie, bad }: { share: number; month: number | null; tie: Tie; bad: boolean }): { advice: Advice; why: string } {
  const share = Math.round(exact)
  const grew = Math.round(month ?? 0)
  const big = `Takes ${share}% of the server's time`
  if (share >= LIMITS.split && grew >= LIMITS.growth) return tie === "high" ? { advice: "watch", why: `${big} and grows, but is tied to other modules. Fix slow queries or use a bigger server first` } : { advice: "split", why: `${big} and grew ${grew}% in a month` }
  if (bad) return { advice: "watch", why: "Slow, or too many errors" }
  if (share >= LIMITS.watch) return { advice: "watch", why: big }
  if (grew >= LIMITS.growth && share >= LIMITS.small) return { advice: "watch", why: `Grew ${grew}% in a month` }
  return { advice: "fine", why: grew >= LIMITS.growth ? "Grows fast, but is still small" : "Nothing to do" }
}

/** Every module over the last 30 days, the heaviest first: is it time to run one as its own service? */
export function verdicts(clinics: Clinic[]): Verdict[] {
  const sum = (m: ModuleId, from: number, days: number) => {
    let total = NONE
    for (const c of clinics) for (let i = from; i < from + days; i++) total = add(total, dayUsage(c, m, addDays(today(), -i)))
    return total
  }
  // Today is not over yet, so it is left out.
  const change = (m: ModuleId, days: number) => {
    const before = sum(m, 1 + days, days).requests
    return before ? (sum(m, 1, days).requests / before - 1) * 100 : null
  }
  const rows = ALL_MODULES.map((id) => ({ id, u: sum(id, 1, 30) }))
  const all = rows.reduce((s, r) => s + r.u.time, 0) || 1
  return rows
    .map(({ id, u }) => {
      const facts = { share: (u.time / all) * 100, month: change(id, 30), tie: TIES[id] }
      return { id, ...facts, week: change(id, 7), ms: avgMs(u), ...judge({ ...facts, bad: isBad(u) }) }
    })
    .sort((a, b) => b.share - a.share)
}
