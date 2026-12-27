import { type Clinic, type ModuleId, MODULES, NOW_HOUR, TODAY } from "@/lib/data"
import { addDays } from "@/lib/format"
import { isOn } from "@/lib/store"

// Dummy numbers for the table usage_hourly: requests, errors and response time per clinic, module and hour.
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
const WEIGHT: Record<ModuleId, number> = { patients: 1.3, appointments: 1.7, clinical: 1, billing: 0.9, packages: 0.35, pharmacy: 0.6, app: 1.5, messages: 0.45, loyalty: 0.15, reports: 0.2 }
const SPEED: Record<ModuleId, number> = { patients: 92, appointments: 118, clinical: 104, billing: 131, packages: 96, pharmacy: 122, app: 88, messages: 74, loyalty: 69, reports: 410 }
/** How much a module grows in 30 days. */
const GROWTH: Record<ModuleId, number> = { patients: 0.04, appointments: 0.06, clinical: 0.05, billing: 0.05, packages: 0.03, pharmacy: 0.08, app: 0.18, messages: 0.35, loyalty: 0.02, reports: 0.12 }
const DAY = 86_400_000
const trend = (m: ModuleId, day: string) => (1 + GROWTH[m]) ** ((Date.parse(day) - Date.parse(TODAY)) / DAY / 30)
/** Share of a day's work in each hour. */
const HOURS = [0.3, 0.2, 0.1, 0.1, 0.2, 0.5, 1.2, 2.4, 4.6, 7.4, 9.6, 10.2, 8.8, 6.1, 5.9, 7.2, 8.6, 9.1, 7.8, 4.7, 2.6, 1.4, 0.7, 0.3]

/** The same input always gives the same number from 0 to 1. */
function noise(key: string) {
  let h = 2166136261
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967295
}

function hour(c: Clinic, m: ModuleId, day: string, h: number): Usage {
  if (!isOn(c, m) || day < c.joinedOn || (day === TODAY && h > NOW_HOUR)) return { requests: 0, errors: 0, time: 0 }
  const n = noise(`${c.id}${m}${day}${h}`)
  const sunday = new Date(`${day}T00:00:00Z`).getUTCDay() === 0 ? 0.35 : 1
  const requests = Math.round(c.size * WEIGHT[m] * HOURS[h] * sunday * trend(m, day) * (0.75 + n / 2))
  // Something is wrong in one module of one clinic today, so there is something to find.
  const trouble = c.id === "orthoplus" && m === "pharmacy" && day === TODAY && h >= 9
  return { requests, errors: Math.round(requests * (trouble ? 0.052 : 0.0012 + 0.002 * n)), time: requests * SPEED[m] * (trouble ? 9.5 : 0.85 + n * 0.4) }
}

const add = (a: Usage, b: Usage): Usage => ({ requests: a.requests + b.requests, errors: a.errors + b.errors, time: a.time + b.time })
const NONE: Usage = { requests: 0, errors: 0, time: 0 }
const daysOf = (p: Period) => Array.from({ length: p === "today" ? 1 : p === "7d" ? 7 : 30 }, (_, i) => addDays(TODAY, -i)).reverse()
const cache = new Map<string, Usage>()
function dayUsage(c: Clinic, m: ModuleId, day: string) {
  const key = `${c.id}|${isOn(c, m)}|${m}|${day}`
  let u = cache.get(key)
  if (!u) cache.set(key, (u = HOURS.reduce((sum, _, h) => add(sum, hour(c, m, day, h)), NONE)))
  return u
}

export function usage(clinics: Clinic[], modules: readonly ModuleId[], period: Period) {
  let sum = NONE
  for (const c of clinics) for (const m of modules) for (const d of daysOf(period)) sum = add(sum, dayUsage(c, m, d))
  return sum
}
/** One point for each hour of today, or for each day. */
export function series(clinics: Clinic[], modules: readonly ModuleId[], period: Period) {
  const total = (read: (c: Clinic, m: ModuleId) => Usage) => clinics.reduce((s, c) => modules.reduce((t, m) => add(t, read(c, m)), s), NONE)
  const points = period === "today"
    ? HOURS.slice(0, NOW_HOUR + 1).map((_, h) => ({ label: `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`, ...total((c, m) => hour(c, m, TODAY, h)) }))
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
    for (const c of clinics) for (let i = from; i < from + days; i++) total = add(total, dayUsage(c, m, addDays(TODAY, -i)))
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
