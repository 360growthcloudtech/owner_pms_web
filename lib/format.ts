const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`
export const num = (n: number) => Math.round(n).toLocaleString("en-IN")
export const percent = (n: number) => `${n.toFixed(n < 1 ? 2 : 1)}%`
/** 2026-12-26 to 26 Dec 2026. */
export const date = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`
/** 2026-12-26 14:20 to 26 Dec, 2:20 PM. */
export function dateTime(d: string) {
  const h = Number(d.slice(11, 13))
  return `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}, ${h % 12 || 12}:${d.slice(14, 16)} ${h < 12 ? "AM" : "PM"}`
}
/** The day on the clock of this person, such as 2026-12-26. */
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
export const today = () => isoDay(new Date())
export const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5)
export const initials = (name: string) => name.replace(/^(Dr|Vaidya)\.?\s/, "").split(/\s+/).filter((w) => /\w/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`
